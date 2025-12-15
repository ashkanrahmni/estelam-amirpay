import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class MatchingCardWithNationalCodeDto {
  @ApiProperty({ description: 'Card number' })
  @IsString()
  @IsNotEmpty()
  cardNumber: string;

  @ApiProperty({ description: 'National code' })
  @IsString()
  @IsNotEmpty()
  nationalCode: string;

  @ApiProperty({ description: 'Birth date (YYYYMMDD or YYYY/MM/DD)' })
  @IsString()
  @IsNotEmpty()
  birthDate: string;
}

