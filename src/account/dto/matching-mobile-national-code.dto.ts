import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class MatchingNationalCodeWithMobileNoDto {
  @ApiProperty({ description: 'Mobile number' })
  @IsString()
  @IsNotEmpty()
  mobileNumber: string;

  @ApiProperty({ description: 'National code' })
  @IsString()
  @IsNotEmpty()
  nationalCode: string;
}

