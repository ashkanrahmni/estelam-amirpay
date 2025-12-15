import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class InquiryIBANDto {
  @ApiProperty({ description: 'IBAN number' })
  @IsString()
  @IsNotEmpty()
  iban: string;
}

