import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class IBANInquiry extends Document {
  @Prop({ required: true })
  iban: string;

  @Prop({ required: true })
  bank: string;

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

export const IBANInquirySchema = SchemaFactory.createForClass(IBANInquiry);

