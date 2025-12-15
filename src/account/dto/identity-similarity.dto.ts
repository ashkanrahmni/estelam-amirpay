import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class IdentitySimilarityDto {
  @ApiProperty({ description: 'National code' })
  @IsString()
  @IsNotEmpty()
  nationalCode: string;

  @ApiProperty({ description: 'Birth date' })
  @IsString()
  @IsNotEmpty()
  birthDate: string;

  @ApiProperty({ description: 'First name', required: false })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiProperty({ description: 'Last name', required: false })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiProperty({ description: 'Full name', required: false })
  @IsString()
  @IsOptional()
  fullName?: string;

  @ApiProperty({ description: 'Father name', required: false })
  @IsString()
  @IsOptional()
  fatherName?: string;
}

