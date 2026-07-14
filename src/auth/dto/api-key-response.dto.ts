import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiKeyResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  tenantId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  prefix: string;

  @ApiProperty({ type: [String], example: ['crm:read', 'crm:write'] })
  scopes: string[];

  @ApiPropertyOptional({ description: 'Depois desta data a chave para de funcionar automaticamente' })
  expiresAt?: Date | null;

  @ApiPropertyOptional()
  revokedAt?: Date | null;

  @ApiPropertyOptional()
  lastUsedAt?: Date | null;

  @ApiProperty()
  createdAt: Date;
}

export class CreatedApiKeyResponseDto extends ApiKeyResponseDto {
  @ApiProperty({ description: 'Valor em texto puro da chave. É exibido apenas nesta resposta — guarde com segurança.' })
  plainKey: string;
}
