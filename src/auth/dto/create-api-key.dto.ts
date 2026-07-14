import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { ALL_SCOPES } from '../scopes';

export class CreateApiKeyDto {
  @ApiProperty({ example: 'cliente-123', description: 'Tenant que essa chave vai representar' })
  @IsString()
  @IsNotEmpty()
  tenantId: string;

  @ApiProperty({ example: 'Agente SDR - produção', description: 'Nome descritivo para identificar a chave depois' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    type: [String],
    enum: ALL_SCOPES,
    example: [ALL_SCOPES[0], ALL_SCOPES[1]],
    description: 'Permissões da chave. Se omitido, concede acesso total ao tenant (use com cautela).',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(ALL_SCOPES, { each: true })
  scopes?: string[];

  @ApiPropertyOptional({
    example: 90,
    description: 'Dias até a chave expirar. Padrão: 90. Use 0 para uma chave sem expiração (não recomendado).',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  expiresInDays?: number;
}
