import { Body, Controller, Get, Param, Post, Query, UseInterceptors } from '@nestjs/common';
import { ApiCreatedResponse, ApiHeader, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { RequireScopes } from '../auth/decorators/require-scopes.decorator';
import { API_SCOPES } from '../auth/scopes';
import { TenantId } from '../common/decorators/tenant-id.decorator';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor';
import { IntegrationsService } from '../integrations/integrations.service';
import { ErpProviderRegistry } from '../providers/erp/erp-provider.registry';
import { CreateCustomerDto, CustomerResponseDto } from './dto/customer.dto';
import { CreateOrderDto, OrderResponseDto } from './dto/order.dto';
import { ProductResponseDto } from './dto/product.dto';

/**
 * Camada REST genérica para qualquer ERP plugado no ErpProviderRegistry.
 * Usada pelo agente SDR, por exemplo, para checar estoque/preço antes de
 * uma proposta ou para gerar um pedido depois que o negócio é fechado.
 */
@ApiTags('erp')
@ApiHeader({ name: 'x-api-key', description: 'API key do tenant (emitida via /admin/api-keys)', required: true })
@ApiParam({ name: 'provider', example: 'omie', description: 'Conector ERP configurado para o tenant' })
@Controller('erp/:provider')
export class ErpController {
  constructor(
    private readonly registry: ErpProviderRegistry,
    private readonly integrations: IntegrationsService,
  ) {}

  private async resolve(tenantId: string, provider: string) {
    const credentials = await this.integrations.getCredentials(tenantId, 'ERP', provider);
    return { erp: this.registry.get(provider), credentials };
  }

  @Get('products')
  @RequireScopes(API_SCOPES.ERP_READ)
  @ApiOperation({ summary: 'Lista produtos cadastrados no ERP' })
  @ApiOkResponse({ type: [ProductResponseDto] })
  async listProducts(@TenantId() tenantId: string, @Param('provider') provider: string, @Query() query: ListQueryDto) {
    const { erp, credentials } = await this.resolve(tenantId, provider);
    return erp.listProducts(credentials, query);
  }

  @Get('products/:id')
  @RequireScopes(API_SCOPES.ERP_READ)
  @ApiOperation({ summary: 'Busca um produto pelo id' })
  @ApiOkResponse({ type: ProductResponseDto })
  async getProduct(@TenantId() tenantId: string, @Param('provider') provider: string, @Param('id') id: string) {
    const { erp, credentials } = await this.resolve(tenantId, provider);
    return erp.getProduct(credentials, id);
  }

  @Get('customers/:id')
  @RequireScopes(API_SCOPES.ERP_READ)
  @ApiOperation({ summary: 'Busca um cliente pelo id' })
  @ApiOkResponse({ type: CustomerResponseDto })
  async getCustomer(@TenantId() tenantId: string, @Param('provider') provider: string, @Param('id') id: string) {
    const { erp, credentials } = await this.resolve(tenantId, provider);
    return erp.getCustomer(credentials, id);
  }

  @Post('customers')
  @RequireScopes(API_SCOPES.ERP_WRITE)
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: 'Cria um cliente no ERP, normalmente ao converter um negócio fechado' })
  @ApiCreatedResponse({ type: CustomerResponseDto })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Evita duplicar o cliente se a requisição for reenviada (ex: após timeout)',
  })
  async createCustomer(
    @TenantId() tenantId: string,
    @Param('provider') provider: string,
    @Body() dto: CreateCustomerDto,
  ) {
    const { erp, credentials } = await this.resolve(tenantId, provider);
    return erp.createCustomer(credentials, dto);
  }

  @Post('orders')
  @RequireScopes(API_SCOPES.ERP_WRITE)
  @UseInterceptors(IdempotencyInterceptor)
  @ApiOperation({ summary: 'Cria um pedido de venda no ERP' })
  @ApiCreatedResponse({ type: OrderResponseDto })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Evita duplicar o pedido se a requisição for reenviada (ex: após timeout) — essencial aqui, já que reenviar sem essa chave pode gerar cobrança/pedido em duplicidade',
  })
  async createOrder(@TenantId() tenantId: string, @Param('provider') provider: string, @Body() dto: CreateOrderDto) {
    const { erp, credentials } = await this.resolve(tenantId, provider);
    return erp.createOrder(credentials, dto);
  }

  @Get('orders/:id')
  @RequireScopes(API_SCOPES.ERP_READ)
  @ApiOperation({ summary: 'Busca um pedido pelo id' })
  @ApiOkResponse({ type: OrderResponseDto })
  async getOrder(@TenantId() tenantId: string, @Param('provider') provider: string, @Param('id') id: string) {
    const { erp, credentials } = await this.resolve(tenantId, provider);
    return erp.getOrder(credentials, id);
  }
}
