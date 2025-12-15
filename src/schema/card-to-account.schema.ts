import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class CardToAccount extends Document {
  @Prop({ required: true })
  cardNumber: string;

  @Prop({ required: true })
  type: string;

  @Prop({ required: true })
  bank: string;

  @Prop({ required: true })
  depositNumber: string;

  @Prop({ default: true })
  success: boolean;

  @Prop()
  message?: string;
}

export const CardToAccountSchema = SchemaFactory.createForClass(CardToAccount);

