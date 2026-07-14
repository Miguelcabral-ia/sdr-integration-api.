import { ApiProperty } from '@nestjs/swagger';

export class IntegrationResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  tenantId: string;

  @ApiProperty({ enum: ['CRM', 'ERP'] })
  type: 'CRM' | 'ERP';

  @ApiProperty()
  provider: string;

  @ApiProperty()
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
