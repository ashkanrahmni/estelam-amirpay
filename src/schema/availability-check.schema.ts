import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class AvailabilityCheck extends Document {
  @Prop({ type: Object, required: true })
  availabilityReport: Record<string, string>;

  @Prop({ default: true })
  success: boolean;

  @Prop()
  message?: string;
}

export const AvailabilityCheckSchema =
  SchemaFactory.createForClass(AvailabilityCheck);

