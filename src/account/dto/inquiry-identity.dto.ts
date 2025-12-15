import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class InquiryIdentityDto {
  @ApiProperty({
    description: 'کدملی ۱۰ رقمی',
    example: '0123456789',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{10}$/, {
    message: 'کدملی باید ۱۰ رقم باشد',
  })
  nationalCode: string;

  @ApiProperty({
    description: 'تاریخ تولد معتبر بر اساس تقویم شمسی با فرمت YYYYmmDD',
    example: '13600331',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{8}$/, {
    message: 'تاریخ تولد باید با فرمت YYYYmmDD (8 رقم) باشد',
  })
  birthDate: string;
}

