import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class MatchingAccountWithFirstLastNameDto {
  @ApiProperty({
    description: 'شماره حساب - Deposit/Account number',
    example: '1234567890',
  })
  @IsString()
  @IsNotEmpty()
  depositNumber: string;

  @ApiProperty({
    description: 'نام بانک - Bank name',
    example: 'MELLAT',
  })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiProperty({
    description: 'نام و نام خانوادگی - Full name',
    example: 'علی احمدی',
  })
  @IsString()
  @IsNotEmpty()
  fullName: string;
}

