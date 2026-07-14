import { Body, Controller, Get, Param, Patch, Post, Query, UseInterceptors } from '@nestjs/common';
import { ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { RequireScopes } from '../auth/decorators/require-scopes.decorator';
import { API_SCOPES } from '../auth/scopes';
import { TenantId } from '../common/decorators/tenant-id.decorator';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor';
import { CrmProviderRegistry } from '../providers/crm/crm-provider.registry';
import { IntegrationsService } from '../integrations/integrations.service';
import { ContactResponseDto, CreateContactDto, UpdateContactDto } from './dto/contact.dto';
import { CreateDealDto, DealResponseDto, UpdateDealDto } from './dto/deal.dto';

/**
 * Camada REST genérica para qualquer CRM plugado no CrmProviderRegistry.
 * O agente SDR sempre fala com este controller; o provider (:provider) decide
 * para qual sistema do cliente a chamada é traduzida.
 */
@ApiTags('crm')
@ApiHeader({ name: 'x-api-key', description: 'API key do tenant (emitida via /admin/api-keys)', required: true })
@ApiParam({ name: 'provider', example: 'hubspot', description: 'Conector CRM configurado para o tenant' })
@Controller('crm/:provider')
export class CrmController {
  constructor(
    private readonly registry: CrmProviderRegistry,
    private readonly integrations: IntegrationsService,
  ) {}

  private async resolve(tenantId: string, provider: string) {
    const credentials = await this.integrations.getCredentials(tenantId, 'CRM', provider);
    return { crm: this.registry.get(provider), credentials };
  }

  @Get('contacts')
  @RequireScopes(API_SCOPES.CRM_READ)
  @ApiOperation({ summary: 'Lista contatos no CRM do cliente' })
  @ApiOkResponse({ type: [ContactResponseDto] })
  async listContacts(@TenantId() tenantId: string, @Param('provider') provider: string, @Query() query: ListQueryDto) {
    const { crm, credentials } = await this.resolve(tenantId, provider);
    return crm.listContacts(credentials, query);
  }

  @Get('contacts/:id')
  @RequireScopes(API_SCOPES.CRM_READ)
  @ApiOperation({ summary: 'Busca um contato pelo id' })
  @ApiOkResponse({ type: ContactResponseDto })
  async getContact(@TenantId() tenantId: string, @Param('provider') provider: string, @Param('id') id: string) {
    const { crm, credentials } = await this.resolve(tenantId, provider);
    return crm.getContact(credentials, id);
  }

  @Post('contacts')
  @RequireScopes(API_SCOPES.CRM_WRITE)
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: 'Cria um contato/lead no CRM' })
  @ApiCreatedResponse({ type: ContactResponseDto })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Evita duplicar o contato se a requisição for reenviada (ex: após timeout)',
  })
  async createContact(
    @TenantId() tenantId: string,
    @Param('provider') provider: string,
    @Body() dto: CreateContactDto,
  ) {
    const { crm, credentials } = await this.resolve(tenantId, provider);
    return crm.createContact(credentials, dto);
  }

  @Patch('contacts/:id')
  @RequireScopes(API_SCOPES.CRM_WRITE)
  @ApiOperation({ summary: 'Atualiza um contato existente' })
  @ApiOkResponse({ type: ContactResponseDto })
  async updateContact(
    @TenantId() tenantId: string,
    @Param('provider') provider: string,
    @Param('id') id: string,
    @Body() dto: UpdateContactDto,
  ) {
    const { crm, credentials } = await this.resolve(tenantId, provider);
    return crm.updateContact(credentials, id, dto);
  }

  @Get('deals')
  @RequireScopes(API_SCOPES.CRM_READ)
  @ApiOperation({ summary: 'Lista negócios/oportunidades no CRM' })
  @ApiOkResponse({ type: [DealResponseDto] })
  async listDeals(@TenantId() tenantId: string, @Param('provider') provider: string, @Query() query: ListQueryDto) {
    const { crm, credentials } = await this.resolve(tenantId, provider);
    return crm.listDeals(credentials, query);
  }

  @Get('deals/:id')
  @RequireScopes(API_SCOPES.CRM_READ)
  @ApiOperation({ summary: 'Busca um negócio pelo id' })
  @ApiOkResponse({ type: DealResponseDto })
  async getDeal(@TenantId() tenantId: string, @Param('provider') provider: string, @Param('id') id: string) {
    const { crm, credentials } = await this.resolve(tenantId, provider);
    return crm.getDeal(credentials, id);
  }

  @Post('deals')
  @RequireScopes(API_SCOPES.CRM_WRITE)
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: 'Cria um negócio/oportunidade no CRM, geralmente ao qualificar um lead' })
  @ApiCreatedResponse({ type: DealResponseDto })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Evita duplicar o negócio se a requisição for reenviada (ex: após timeout)',
  })
  async createDeal(@TenantId() tenantId: string, @Param('provider') provider: string, @Body() dto: CreateDealDto) {
    const { crm, credentials } = await this.resolve(tenantId, provider);
    return crm.createDeal(credentials, dto);
  }

  @Patch('deals/:id')
  @RequireScopes(API_SCOPES.CRM_WRITE)
  @ApiOperation({ summary: 'Atualiza um negócio existente (ex: mudar de estágio no funil)' })
  @ApiOkResponse({ type: DealResponseDto })
  async updateDeal(
    @TenantId() tenantId: string,
    @Param('provider') provider: string,
    @Param('id') id: string,
    @Body() dto: UpdateDealDto,
  ) {
    const { crm, credentials } = await this.resolve(tenantId, provider);
    return crm.updateDeal(credentials, id, dto);
  }
}
