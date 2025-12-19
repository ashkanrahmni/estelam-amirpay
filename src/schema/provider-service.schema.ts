import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class ProviderService extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  icon: string; // Image URL from web

  @Prop({ default: true })
  status: boolean;

  @Prop()
  description?: string;

  @Prop()
  apiKey?: string;

  @Prop()
  apiSecret?: string;

  @Prop()
  endpoint?: string;
}

export const ProviderServiceSchema = SchemaFactory.createForClass(ProviderService);

