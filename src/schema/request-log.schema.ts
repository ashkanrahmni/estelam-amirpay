import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class RequestLog extends Document {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  endpoint: string;

  @Prop({ required: true })
  method: string;

  @Prop({ type: Object, default: {} })
  requestData?: any;

  @Prop({ type: Object, default: {} })
  responseData?: any;

  @Prop({ default: true })
  success: boolean;

  @Prop()
  errorMessage?: string;

  @Prop()
  ipAddress?: string;

  @Prop()
  userAgent?: string;
  
  @Prop()
  typeRequest: string;

  @Prop({ default: 0 })
  cost?: number; 
}

export const RequestLogSchema = SchemaFactory.createForClass(RequestLog);

