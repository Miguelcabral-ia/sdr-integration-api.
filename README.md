# SDR Integration API

Middleware REST entre um agente SDR já existente e os sistemas (CRM/ERP) dos
clientes. O agente não precisa saber nada sobre HubSpot, Pipedrive, Omie ou
Bling — ele fala sempre o mesmo contrato REST, e esta API traduz para o
sistema configurado em cada tenant.

## Stack

Node.js + TypeScript + NestJS + Prisma + Swagger.

## Arquitetura (Providers)

```
src/
  providers/
    crm/
      interfaces/crm-provider.interface.ts   <- contrato CrmProvider
      interfaces/crm.types.ts                <- tipos de domínio (Contact, Deal)
      crm-provider.registry.ts               <- resolve provider pelo nome
      crm.module.ts                          <- registra os conectores disponíveis
      connectors/hubspot/hubspot-crm.provider.ts
      connectors/pipedrive/pipedrive-crm.provider.ts
    erp/
      interfaces/erp-provider.interface.ts   <- contrato ErpProvider
      interfaces/erp.types.ts
      erp-provider.registry.ts
      erp.module.ts
      connectors/omie/omie-erp.provider.ts
      connectors/bling/bling-erp.provider.ts
  crm/            <- controller REST genérico /crm/:provider/...
  erp/            <- controller REST genérico /erp/:provider/...
  integrations/   <- CRUD de credenciais por tenant (criptografadas) + Prisma
  auth/           <- API keys, guard global de autenticação
  health/         <- health check público
  common/filters/ <- tratamento de erro consistente
```

Os controllers (`CrmController`, `ErpController`) não conhecem HubSpot, Omie,
etc. Eles dependem apenas de `CrmProvider` / `ErpProvider` (interfaces) e do
registry, que resolve a implementação certa a partir do parâmetro de rota
`:provider`. Isso significa que **adicionar um novo conector não exige tocar
em controller, DTO ou service existente**.

### Como adicionar um novo conector de CRM

1. Crie `src/providers/crm/connectors/<nome>/<nome>-crm.provider.ts` implementando
   a interface `CrmProvider` (veja `hubspot-crm.provider.ts` como exemplo).
2. Registre a classe em `src/providers/crm/crm.module.ts`: adicione em
   `providers` e no array injetado na `useFactory` do token `CRM_PROVIDERS`.
3. Pronto — o novo provider já responde em `/crm/<nome>/...`.

O mesmo vale para ERP em `src/providers/erp/`.

## Autenticação

Toda rota (exceto `/health` e `/admin/api-keys`) exige o header `x-api-key`.
O **tenant nunca é declarado livremente pelo cliente** — ele é resolvido a
partir da API key autenticada, o que impede um tenant de se passar por outro
só trocando um header.

As chaves são emitidas via `/admin/api-keys`, protegido por um segredo de
administração separado (`x-admin-secret`, definido em `ADMIN_API_SECRET`),
já que esse é o único endpoint que precisa funcionar antes de existir
qualquer API key.

```bash
# 1. Admin emite uma API key para o tenant "cliente-123", só com os escopos necessários
curl -X POST http://localhost:3000/admin/api-keys \
  -H "x-admin-secret: $ADMIN_API_SECRET" -H "Content-Type: application/json" \
  -d '{"tenantId":"cliente-123","name":"Agente SDR - produção","scopes":["crm:read","crm:write","erp:read","erp:write"]}'
# -> { "plainKey": "sdr_live_...", ... }  (só aparece nesta resposta — guarde com segurança)

# 2. O agente SDR usa essa chave em toda chamada
curl -X POST http://localhost:3000/integrations \
  -H "x-api-key: sdr_live_..." -H "Content-Type: application/json" \
  -d '{"type":"CRM","provider":"hubspot","credentials":{"accessToken":"..."}}'
```

### Escopos (permissões granulares)

Cada chave carrega um subconjunto de `crm:read`, `crm:write`, `erp:read`,
`erp:write`, `integrations:read`, `integrations:write`. Se `scopes` for
omitido na criação, a chave recebe acesso total ao tenant — prefira sempre
listar só o necessário (ex: uma chave que só consulta estoque não precisa de
`crm:write`). Uma chamada sem o escopo exigido recebe `403` explicando qual
escopo está faltando.

### Expiração e rotação

Toda chave expira em 90 dias por padrão (`API_KEY_DEFAULT_TTL_DAYS`, ou
`expiresInDays` por chave na criação; `expiresInDays: 0` desativa a
expiração — evite). Para trocar uma chave sem downtime:

```bash
# Cria uma chave substituta com os mesmos escopos e agenda a chave antiga
# para expirar em 24h (dá tempo do agente trocar de chave)
curl -X POST "http://localhost:3000/admin/api-keys/$KEY_ID/rotate?graceHours=24" \
  -H "x-admin-secret: $ADMIN_API_SECRET"
```

Para revogar uma chave comprometida imediatamente: `DELETE /admin/api-keys/:id`.

## Multi-tenant e credenciais

Cada tenant configura suas próprias credenciais por conector via
`POST /integrations`. As credenciais são criptografadas (AES-256-GCM) antes
de ir para o banco (`Integration` no Prisma) e só são decifradas no momento
da chamada ao provider.

## Segurança e confiabilidade

- **Helmet** — cabeçalhos HTTP de segurança padrão em toda resposta.
- **Rate limiting** — 120 requisições/minuto por IP (`@nestjs/throttler`), configurável em `app.module.ts`.
- **Tratamento de erro consistente** — um filtro global garante que toda resposta de erro tenha o mesmo formato (incluindo `requestId`) e que falhas nos sistemas externos (CRM/ERP) nunca vazem stack trace, headers ou payload bruto do provider; viram um `502`/`503` genérico.
- **Timeout + retry nas chamadas aos providers** — 10s de timeout e até 3 tentativas com backoff exponencial por chamada a CRM/ERP externo. O retry só reenvia métodos seguros (GET/HEAD/PUT/DELETE) ou erros de rede/429 — **nunca POST/PATCH**, para não duplicar um contato/pedido no CRM/ERP do cliente por causa de uma falha passageira.
- **Idempotency-Key** — envie esse header em `POST /crm/:provider/contacts`, `/deals`, `/erp/:provider/customers` e `/orders` para que um reenvio (timeout, retry do agente) devolva a resposta original em vez de criar um registro duplicado no CRM/ERP do cliente. Recomendado sempre que o agente puder reenviar a mesma ação.
- **Request-id / correlação de logs** — toda requisição recebe um `x-request-id` (aceita um enviado por você, ou gera um novo) devolvido no header da resposta e presente em todo log e erro; use para localizar rapidamente uma chamada específica ao debugar a integração.
- **Métricas Prometheus** — `GET /metrics` (público, sem rate limit) expõe `http_requests_total` e `http_request_duration_seconds` por rota/status/método, além das métricas padrão do processo Node (CPU, memória, event loop lag, GC). Aponte seu Prometheus/Grafana pra esse endpoint.
- **CORS configurável** — desabilitado por padrão (same-origin); libere origens específicas via `CORS_ORIGIN` se o agente SDR rodar como app de navegador.
- **Validação de ambiente no boot** — a aplicação recusa subir se `DATABASE_URL`, `CREDENTIALS_ENCRYPTION_KEY` ou `ADMIN_API_SECRET` estiverem ausentes ou malformados, em vez de falhar de forma confusa em runtime.
- **Health check** — `GET /health` (público, sem rate limit) verifica a conexão com o Postgres; use para readiness/liveness probes.

## Endpoints principais

- `POST /admin/api-keys` / `GET /admin/api-keys?tenantId=` / `DELETE /admin/api-keys/:id` — gestão de API keys (`x-admin-secret`)
- `POST /integrations` — cadastra/atualiza credenciais de um conector
- `GET /integrations` — lista integrações do tenant
- `DELETE /integrations/:type/:provider` — desativa uma integração
- `GET/POST/PATCH /crm/:provider/contacts[/:id]`
- `GET/POST/PATCH /crm/:provider/deals[/:id]`
- `GET /erp/:provider/products[/:id]`
- `GET/POST /erp/:provider/customers[/:id]`
- `GET/POST /erp/:provider/orders[/:id]`
- `POST /admin/api-keys/:id/rotate` — rotaciona uma API key (cria substituta, agenda revogação da antiga)
- `GET /health` — status da aplicação e do banco (público)
- `GET /metrics` — métricas Prometheus (público)

Documentação interativa (Swagger) em `/docs` após subir a aplicação.

## Rodando localmente

```bash
cp .env.example .env

# gere valores reais para os segredos do .env
# CREDENTIALS_ENCRYPTION_KEY: openssl rand -base64 32
# ADMIN_API_SECRET:           openssl rand -hex 32

# sobe o Postgres local (usuário/senha/banco já batem com o .env.example)
docker compose up -d

npm install
npx prisma migrate dev --name init
npm run start:dev
```

Para derrubar o banco: `docker compose down` (adicione `-v` para apagar o volume de dados).

## Testes

```bash
npm test          # unitários (Jest)
npm run test:e2e  # end-to-end
npm run lint       # ESLint
```

## Exemplo de fluxo completo

```bash
# 1. Admin emite a API key do tenant
curl -X POST http://localhost:3000/admin/api-keys \
  -H "x-admin-secret: $ADMIN_API_SECRET" -H "Content-Type: application/json" \
  -d '{"tenantId":"cliente-123","name":"Agente SDR"}'

# 2. Cliente cadastra as credenciais do HubSpot
curl -X POST http://localhost:3000/integrations \
  -H "x-api-key: sdr_live_..." -H "Content-Type: application/json" \
  -d '{"type":"CRM","provider":"hubspot","credentials":{"accessToken":"..."}}'

# 3. Agente SDR cria um contato via middleware, sem saber que é HubSpot
# (Idempotency-Key é opcional, mas recomendado: se o agente reenviar
# essa chamada por timeout, a resposta original é devolvida em vez de
# criar um segundo contato no HubSpot)
curl -X POST http://localhost:3000/crm/hubspot/contacts \
  -H "x-api-key: sdr_live_..." -H "Content-Type: application/json" \
  -H "Idempotency-Key: lead-42-primeiro-contato" \
  -d '{"name":"Maria Silva","email":"maria@empresa.com"}'
```

## Checklist para integrar o agente SDR

1. Suba a API (localmente ou em produção) com os segredos gerados de verdade — a aplicação recusa subir com os valores de exemplo do `.env.example`.
2. Emita uma API key por tenant em `/admin/api-keys` e guarde o `plainKey` no cofre de segredos do agente (ele não pode ser recuperado depois).
3. Cadastre as credenciais de CRM/ERP de cada tenant via `/integrations`.
4. No agente, sempre envie `x-api-key`; para toda ação de criação (contato, negócio, cliente, pedido), gere um `Idempotency-Key` estável por ação (ex: hash do lead + tipo de ação) e reenvie a mesma chave em caso de retry.
5. Trate `502`/`503` como "tente de novo mais tarde" (falha do CRM/ERP do cliente) e `4xx` como erro de dado/uso — o campo `requestId` da resposta de erro aponta o log correspondente no servidor.
6. Explore o `/docs` (Swagger) para ver exatamente o formato de cada request/response antes de codar a integração.

## O que ainda não está aqui

- **Tracing distribuído** (OpenTelemetry/Jaeger/Tempo/Datadog) — hoje a correlação é feita via `requestId` nos logs e métricas Prometheus. Vale adicionar quando houver um backend de tracing definido para apontar os exporters.
- Rotação **automática agendada** de API keys (ex: via cron) — hoje o endpoint `/admin/api-keys/:id/rotate` existe e funciona, mas quem decide quando rotacionar ainda é você/um job externo.
- Prometheus e Grafana já expostos via `/metrics`, mas sem dashboards/alertas pré-configurados.
