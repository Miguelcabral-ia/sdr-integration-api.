import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from './decorators/public.decorator';
import { ApiKeyResponseDto, CreatedApiKeyResponseDto } from './dto/api-key-response.dto';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { AdminGuard } from './guards/admin.guard';
import { ApiKeysService } from './api-keys.service';
import { ApiScope } from './scopes';

/**
 * Endpoints de administração das API keys usadas pelo agente SDR para se
 * autenticar. Protegidos por `x-admin-secret` (não por API key de tenant),
 * já que são o ponto de bootstrap da autenticação.
 */
@ApiTags('admin/api-keys')
@ApiHeader({ name: 'x-admin-secret', description: 'Segredo de administração (ADMIN_API_SECRET)', required: true })
@Public()
@UseGuards(AdminGuard)
@Controller('admin/api-keys')
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Post()
  @ApiOperation({ summary: 'Emite uma nova API key para um tenant. O valor em texto puro só aparece nesta resposta.' })
  @ApiResponse({ status: 201, type: CreatedApiKeyResponseDto })
  create(@Body() dto: CreateApiKeyDto): Promise<CreatedApiKeyResponseDto> {
    return this.apiKeysService.create(dto.tenantId, dto.name, {
      scopes: dto.scopes as ApiScope[] | undefined,
      expiresInDays: dto.expiresInDays,
    });
  }

  @Get()
  @ApiOperation({ summary: 'Lista as API keys de um tenant' })
  @ApiQuery({ name: 'tenantId', required: true })
  @ApiResponse({ status: 200, type: [ApiKeyResponseDto] })
  list(@Query('tenantId') tenantId: string): Promise<ApiKeyResponseDto[]> {
    return this.apiKeysService.listByTenant(tenantId);
  }

  @Post(':id/rotate')
  @ApiOperation({
    summary: 'Rotaciona uma API key: cria uma substituta com os mesmos escopos e agenda a revogação da antiga',
  })
  @ApiQuery({
    name: 'graceHours',
    required: false,
    description: 'Horas até a chave antiga parar de funcionar de vez (padrão: 24)',
  })
  @ApiResponse({ status: 201, type: CreatedApiKeyResponseDto })
  rotate(@Param('id') id: string, @Query('graceHours') graceHours?: string): Promise<CreatedApiKeyResponseDto> {
    return this.apiKeysService.rotate(id, graceHours ? Number(graceHours) : undefined);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoga uma API key imediatamente' })
  revoke(@Param('id') id: string): Promise<void> {
    return this.apiKeysService.revoke(id);
  }
}
