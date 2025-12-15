import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class ApiKey extends Document {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true, unique: true })
  token: string;

  @Prop()
  name?: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  error?: string;

  @Prop()
  lastUsedAt?: Date;

  @Prop()
  expiresAt?: Date;
}

export const ApiKeySchema = SchemaFactory.createForClass(ApiKey);

