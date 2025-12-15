import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class CardToIBAN extends Document {
  @Prop({ required: true })
  cardNumber: string;

  @Prop({ required: true })
  type: string;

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

  @Prop({ default: true })
  success: boolean;

  @Prop()
  message?: string;
}

export const CardToIBANSchema = SchemaFactory.createForClass(CardToIBAN);

