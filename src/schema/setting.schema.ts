import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Setting extends Document {
  @Prop({ required: true , default: 0})
  commission: number;

  @Prop({ required: true , default: 'support@amirpay.top'})
  email: string;

  @Prop({ required: true , default: 'support@amirpay.top'})
  phone: string;

  @Prop({ required: true , default: 'Tehran, Iran'})
  address: string;

  @Prop({ required: false, default: '' })
  privactPolicy?: string;

  @Prop()
  termsOfService: string;
}

export const SettingSchema = SchemaFactory.createForClass(Setting);

