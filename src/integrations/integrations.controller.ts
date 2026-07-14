import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { IntegrationType } from '@prisma/client';
import { RequireScopes } from '../auth/decorators/require-scopes.decorator';
import { API_SCOPES } from '../auth/scopes';
import { TenantId } from '../common/decorators/tenant-id.decorator';
import { IntegrationResponseDto } from './dto/integration-response.dto';
import { UpsertIntegrationDto } from './dto/upsert-integration.dto';
import { IntegrationsService } from './integrations.service';

@ApiTags('integrations')
@ApiHeader({ name: 'x-api-key', description: 'API key do tenant (emitida via /admin/api-keys)', required: true })
@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Post()
  @RequireScopes(API_SCOPES.INTEGRATIONS_WRITE)
  @ApiOperation({ summary: 'Cadastra ou atualiza as credenciais de um conector (CRM ou ERP) para o tenant' })
  @ApiResponse({ status: 201, type: IntegrationResponseDto })
  upsert(@TenantId() tenantId: string, @Body() dto: UpsertIntegrationDto): Promise<IntegrationResponseDto> {
    return this.integrationsService.upsert(tenantId, dto);
  }

  @Get()
  @RequireScopes(API_SCOPES.INTEGRATIONS_READ)
  @ApiOperation({ summary: 'Lista as integrações configuradas para o tenant' })
  @ApiResponse({ status: 200, type: [IntegrationResponseDto] })
  list(@TenantId() tenantId: string): Promise<IntegrationResponseDto[]> {
    return this.integrationsService.listByTenant(tenantId);
  }

  @Delete(':type/:provider')
  @RequireScopes(API_SCOPES.INTEGRATIONS_WRITE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desativa a integração de um provider para o tenant' })
  @ApiParam({ name: 'type', enum: ['CRM', 'ERP'] })
  @ApiParam({ name: 'provider', example: 'hubspot' })
  deactivate(
    @TenantId() tenantId: string,
    @Param('type') type: IntegrationType,
    @Param('provider') provider: string,
  ): Promise<void> {
    return this.integrationsService.deactivate(tenantId, type, provider);
  }
}
