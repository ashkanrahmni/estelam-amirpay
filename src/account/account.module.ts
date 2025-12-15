import { Module } from "@nestjs/common";
import { accountService } from "./account.service";
import { AccountController } from "./account.controller";
import { MongooseModule } from "@nestjs/mongoose";
import { User, UserSchema } from "src/auth/schemas/user.schema";
import { AccountToIBAN, AccountToIBANSchema } from "src/schema/account-to-iban.schema";
import { IBANInquiry, IBANInquirySchema } from "src/schema/iban-inquiry.schema";
import { CardInquiry, CardInquirySchema } from "src/schema/card-inquiry.schema";
import { CardToAccount, CardToAccountSchema } from "src/schema/card-to-account.schema";
import { CardToIBAN, CardToIBANSchema } from "src/schema/card-to-iban.schema";
import { Matching, MatchingSchema } from "src/schema/matching.schema";
import { PostalInquiry, PostalInquirySchema } from "src/schema/postal-inquiry.schema";
import { IdentitySimilarity, IdentitySimilaritySchema } from "src/schema/identity-similarity.schema";
import { AvailabilityCheck, AvailabilityCheckSchema } from "src/schema/availability-check.schema";
import { IdentityInquiry, IdentityInquirySchema } from "src/schema/identity-inquiry.schema";
import { RequestLog, RequestLogSchema } from "src/schema/request-log.schema";
import { Setting, SettingSchema } from "src/schema/setting.schema";
import { AuthModule } from "../auth/auth.module";
import { RequestLogModule } from "../request-log/request-log.module";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: AccountToIBAN.name, schema: AccountToIBANSchema },
      { name: IBANInquiry.name, schema: IBANInquirySchema },
      { name: CardInquiry.name, schema: CardInquirySchema },
      { name: CardToAccount.name, schema: CardToAccountSchema },
      { name: CardToIBAN.name, schema: CardToIBANSchema },
      { name: Matching.name, schema: MatchingSchema },
      { name: PostalInquiry.name, schema: PostalInquirySchema },
      { name: IdentitySimilarity.name, schema: IdentitySimilaritySchema },
      { name: AvailabilityCheck.name, schema: AvailabilityCheckSchema },
      { name: IdentityInquiry.name, schema: IdentityInquirySchema },
      { name: RequestLog.name, schema: RequestLogSchema },
      { name: Setting.name, schema: SettingSchema },
    ]),
    AuthModule,
    RequestLogModule,
  ],
  controllers: [AccountController],
  providers: [accountService],
})
export class AccountModule {}
