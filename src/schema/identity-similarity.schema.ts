import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class IdentitySimilarity extends Document {
  @Prop({ required: true })
  nationalCode: string;

  @Prop({ required: true })
  birthDate: string;

  @Prop()
  firstName?: string;

  @Prop()
  lastName?: string;

  @Prop()
  fullName?: string;

  @Prop()
  fatherName?: string;

  @Prop({ required: true })
  similarity: number;

  @Prop({ type: Object, default: {} })
  details: {
    firstName?: number;
    lastName?: number;
    fatherName?: number;
    birthDate?: string;
  };

  @Prop({ default: true })
  success: boolean;

  @Prop()
  message?: string;
}

export const IdentitySimilaritySchema =
  SchemaFactory.createForClass(IdentitySimilarity);

