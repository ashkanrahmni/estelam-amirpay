import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class InquiryCardDto {
  @ApiProperty({ description: 'Card number' })
  @IsString()
  @IsNotEmpty()
  cardNumber: string;
}

