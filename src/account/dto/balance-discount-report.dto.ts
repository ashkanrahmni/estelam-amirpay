import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class BalanceDiscountReportDto {
  @ApiProperty({
    description: 'سال، ماه و روز باید وارد شود (مثال: 040918).',
    example: '040918',
    pattern: '^\\d{6}$',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{6}$/, {
    message: 'سال، ماه و روز باید وارد شود (مثال: 040918).',
  })
  yearMonthDay: string;
}

