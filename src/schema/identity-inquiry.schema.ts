import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class IdentityInquiry extends Document {
  @Prop({ required: true })
  nationalCode: string;

  @Prop({ required: true })
  birthDate: string;

  @Prop({ type: Object, required: true })
  identityInfo: {
    nationalCode: string;
    firstName?: string;
    lastName?: string;
    fatherName?: string;
    gender?: string;
    identificationNumber?: number;
    identificationSerialCode?: string;
    identificationSerialNumber?: number;
    birthDate?: string;
    alive?: boolean;
    [key: string]: any;
  };

  @Prop({ default: true })
  success: boolean;

  @Prop()
  message?: string;
}

export const IdentityInquirySchema =
  SchemaFactory.createForClass(IdentityInquiry);

