import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProductResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  sku: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  price: number;

  @ApiPropertyOptional()
  stock?: number;

  @ApiPropertyOptional({ description: 'Payload original retornado pelo provider, para campos não mapeados' })
  raw?: unknown;
}
