import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Username or phone',
    example: 'john_doe',
  })
  @IsString()
  @IsNotEmpty()
  usernameOrPhone: string;

  @ApiProperty({
    description: 'Password',
    example: 'SecurePassword123',
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}

