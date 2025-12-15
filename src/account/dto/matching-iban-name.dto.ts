import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class MatchingIBANWithFirstLastNameDto {
  @ApiProperty({ description: 'IBAN number' })
  @IsString()
  @IsNotEmpty()
  iban: string;

  @ApiProperty({ description: 'Full name' })
  @IsString()
  @IsNotEmpty()
  fullName: string;
}

