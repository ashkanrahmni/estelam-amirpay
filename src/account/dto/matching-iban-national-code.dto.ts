import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class MatchingIBANWithNationalCodeDto {
  @ApiProperty({ description: 'IBAN number' })
  @IsString()
  @IsNotEmpty()
  iban: string;

  @ApiProperty({ description: 'National code' })
  @IsString()
  @IsNotEmpty()
  nationalCode: string;

  @ApiProperty({ description: 'Birth date (YYYYMMDD or YYYY/MM/DD)' })
  @IsString()
  @IsNotEmpty()
  birthDate: string;
}

