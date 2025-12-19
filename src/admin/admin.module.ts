import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { User, UserSchema } from '../auth/schemas/user.schema';
import { Setting, SettingSchema } from '../schema/setting.schema';
import { RequestLog, RequestLogSchema } from '../schema/request-log.schema';
import { ProviderService, ProviderServiceSchema } from '../schema/provider-service.schema';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Setting.name, schema: SettingSchema },
      { name: RequestLog.name, schema: RequestLogSchema },
      { name: ProviderService.name, schema: ProviderServiceSchema },
    ]),
    AuthModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}

