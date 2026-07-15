-- Ativa Row Level Security sem nenhuma política nas tabelas da aplicação.
--
-- O Supabase expõe automaticamente uma API REST (PostgREST) para toda tabela
-- do schema "public", acessível com a chave "anon" publicável do projeto,
-- A MENOS que RLS esteja ativado. Como esta aplicação usa o Postgres do
-- Supabase apenas via conexão direta (DATABASE_URL/Prisma) e nunca pretendeu
-- expor essas tabelas por REST, isso deixava ApiKey/Integration/IdempotencyKey
-- legíveis (e, dependendo dos grants padrão do Supabase, potencialmente
-- graváveis) por qualquer um que tivesse a chave "anon" do projeto.
--
-- Ativar RLS sem políticas = acesso negado por padrão para os roles do
-- PostgREST (anon/authenticated). Não afeta esta aplicação: o Prisma conecta
-- como o role "postgres" (dono das tabelas), que ignora RLS por padrão.
ALTER TABLE "Integration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApiKey" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "IdempotencyKey" ENABLE ROW LEVEL SECURITY;
