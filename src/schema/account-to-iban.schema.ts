import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class AccountToIBAN extends Document {
  @Prop({ required: true })
  bankName: string;

  @Prop({ required: true })
  accountNumber: string;

  @Prop({ required: true })
  iban: string;

  @Prop({ required: true })
  depositNumber: string;

  @Prop({ required: true })
  status: string;

  @Prop({ type: Array, default: [] })
  owners: Array<{
    firstName: string;
    lastName: string;
  }>;

  @Prop()
  bankNamePersian?: string;

  @Prop({ default: true })
  success: boolean;

  @Prop()
  message?: string;
}

export const AccountToIBANSchema = SchemaFactory.createForClass(AccountToIBAN);

