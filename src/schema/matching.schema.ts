import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum MatchingType {
  IBAN_NATIONAL_CODE = 'IBAN_NATIONAL_CODE',
  IBAN_NAME = 'IBAN_NAME',
  CARD_NAME = 'CARD_NAME',
  CARD_NATIONAL_CODE = 'CARD_NATIONAL_CODE',
  ACCOUNT_NAME = 'ACCOUNT_NAME',
  MOBILE_NATIONAL_CODE = 'MOBILE_NATIONAL_CODE',
}

@Schema({ timestamps: true })
export class Matching extends Document {
  @Prop({ required: true, enum: MatchingType })
  type: MatchingType;

  @Prop({ required: true })
  matched: boolean;

  @Prop()
  iban?: string;

  @Prop()
  cardNumber?: string;

  @Prop()
  depositNumber?: string;

  @Prop()
  bankName?: string;

  @Prop()
  nationalCode?: string;

  @Prop()
  birthDate?: string;

  @Prop()
  fullName?: string;

  @Prop()
  mobileNumber?: string;

  @Prop({ default: true })
  success: boolean;

  @Prop()
  message?: string;
}

export const MatchingSchema = SchemaFactory.createForClass(Matching);

