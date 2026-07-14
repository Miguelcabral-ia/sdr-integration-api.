import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCustomerDto {
  @ApiProperty({ example: 'Empresa LTDA' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: '12.345.678/0001-99' })
  @IsOptional()
  @IsString()
  document?: string;

  @ApiPropertyOptional({ example: 'financeiro@empresa.com' })
  @IsOptional()
  @IsEmail()
  email?: string;
}

export class CustomerResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  document?: string;

  @ApiPropertyOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Payload original retornado pelo provider, para campos não mapeados' })
  raw?: unknown;
}
