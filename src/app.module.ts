/* eslint-disable @typescript-eslint/no-unused-vars */
import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { MongooseModule } from "@nestjs/mongoose";
import * as dotenv from "dotenv";
import { AccountModule } from "./account/account.module";
import { AuthModule } from "./auth/auth.module";
import { AdminModule } from "./admin/admin.module";
import { ApiKeyModule } from "./api-key/api-key.module";
import { RequestsModule } from "./requests/requests.module";
import { User, UserSchema } from "./auth/schemas/user.schema";
import { RequestLog, RequestLogSchema } from "./schema/request-log.schema";
import { ApiKey, ApiKeySchema } from "./schema/api-key.schema";

dotenv.config();

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI),
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: RequestLog.name, schema: RequestLogSchema },
      { name: ApiKey.name, schema: ApiKeySchema },
    ]),
    AuthModule,
    AccountModule,
    AdminModule,
    ApiKeyModule,
    RequestsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
