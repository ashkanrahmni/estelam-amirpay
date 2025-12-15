import { Bank } from '../common/types';

export const bankNameToPersian: Record<Bank, string> = {
  MARKAZI: 'بانک مرکزی',
  SANAT_VA_MADAN: 'بانک صنعت و معدن',
  MELLAT: 'بانک ملت',
  REFAH: 'بانک رفاه کارگران',
  MASKAN: 'بانک مسکن',
  SEPAH: 'بانک سپه',
  KESHAVARZI: 'بانک کشاورزی',
  MELLI: 'بانک ملی ایران',
  TEJARAT: 'بانک تجارت',
  SADERAT: 'بانک صادرات ایران',
  TOSEAH_SADERAT: 'بانک توسعه صادرات ایران',
  POST: 'پست بانک ایران',
  TOSEAH_TAAVON: 'بانک توسعه تعاون',
  TOSEAH: 'بانک توسعه',
  KARAFARIN: 'بانک کارآفرین',
  PARSIAN: 'بانک پارسیان',
  EGHTESAD_NOVIN: 'بانک اقتصاد نوین',
  SAMAN: 'بانک سامان',
  PASARGAD: 'بانک پاسارگاد',
  SARMAYEH: 'بانک سرمایه',
  SINA: 'بانک سینا',
  MEHR_IRAN: 'بانک مهر ایران',
  SHAHR: 'بانک شهر',
  AYANDEH: 'بانک آینده',
  GARDESHGARI: 'بانک گردشگری',
  DAY: 'بانک دی',
  IRANZAMIN: 'بانک ایران زمین',
  RESALAT: 'بانک رسالت',
  MELAL: 'بانک ملل',
  KHAVARMIANEH: 'بانک خاورمیانه',
  NOOR: 'بانک نور',
  IRAN_VENEZUELA: 'بانک ایران و ونزوئلا',
  UNKNOWN: 'نامشخص',
};

export function getBankPersianName(bank: Bank): string {
  return bankNameToPersian[bank] || 'نامشخص';
}

