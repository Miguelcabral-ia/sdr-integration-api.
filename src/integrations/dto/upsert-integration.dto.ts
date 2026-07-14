import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsObject, IsString } from 'class-validator';

export class UpsertIntegrationDto {
  @ApiProperty({ enum: ['CRM', 'ERP'], description: 'Tipo de integração' })
  @IsIn(['CRM', 'ERP'])
  type: 'CRM' | 'ERP';

  @ApiProperty({ example: 'hubspot', description: 'Nome do provider (deve existir no registry correspondente)' })
  @IsString()
  @IsNotEmpty()
  provider: string;

  @ApiProperty({
    example: { accessToken: 'xxxxx' },
    description: 'Credenciais exigidas pelo provider escolhido (varia por conector)',
  })
  @IsObject()
  credentials: Record<string, string>;
}
