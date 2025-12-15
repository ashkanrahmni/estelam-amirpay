import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RequestLogService } from './request-log.service';
import { RequestLog, RequestLogSchema } from '../schema/request-log.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RequestLog.name, schema: RequestLogSchema },
    ]),
  ],
  providers: [RequestLogService],
  exports: [RequestLogService],
})
export class RequestLogModule {}

