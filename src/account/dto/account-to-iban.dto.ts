import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class AccountToIBANDto {
  @ApiProperty({
    description: 'نام بانک - Bank name',
    example: 'MELLAT',
    enum: [
      'MARKAZI',
      'SANAT_VA_MADAN',
      'MELLAT',
      'REFAH',
      'MASKAN',
      'SEPAH',
      'KESHAVARZI',
      'MELLI',
      'TEJARAT',
      'SADERAT',
      'TOSEAH_SADERAT',
      'POST',
      'TOSEAH_TAAVON',
      'TOSEAH',
      'KARAFARIN',
      'PARSIAN',
      'EGHTESAD_NOVIN',
      'SAMAN',
      'PASARGAD',
      'SARMAYEH',
      'SINA',
      'MEHR_IRAN',
      'SHAHR',
      'AYANDEH',
      'GARDESHGARI',
      'DAY',
      'IRANZAMIN',
      'RESALAT',
      'MELAL',
      'KHAVARMIANEH',
      'NOOR',
      'IRAN_VENEZUELA',
      'UNKNOWN',
    ],
  })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiProperty({
    description: 'شماره حساب بانکی - Account number',
    example: '1234567890',
  })
  @IsString()
  @IsNotEmpty()
  accountNumber: string;
}

