import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class PostalInquiry extends Document {
  @Prop({ required: true })
  code: string;

  @Prop({ required: true })
  postalCode: string;

  @Prop({ required: true })
  address: string;

  @Prop()
  province: string;

  @Prop()
  district?: string;

  @Prop()
  street?: string;

  @Prop()
  floor?: string;

  @Prop()
  no?: string;

  @Prop({ default: true })
  success: boolean;

  @Prop()
  message?: string;
}

export const PostalInquirySchema = SchemaFactory.createForClass(PostalInquiry);

