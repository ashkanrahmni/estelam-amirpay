import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RequestLog } from '../schema/request-log.schema';

@Injectable()
export class RequestsService {
  private readonly logger = new Logger(RequestsService.name);

  constructor(
    @InjectModel(RequestLog.name)
    private readonly requestLogModel: Model<RequestLog>,
  ) {}


  async getUserRequestLogs(
    userId: string,
    page: number = 1,
    limit: number = 50,
  ) {
    const skip = (page - 1) * limit;

    const [requestLogs, total] = await Promise.all([
      this.requestLogModel
        .find({ userId: userId.toString() })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.requestLogModel.countDocuments({ userId: userId.toString() }),
    ]);

    return {
      requestLogs: requestLogs.map((log: any) => ({
        ...log,
        createdAt: log.createdAt
          ? new Date(log.createdAt).toLocaleString('fa-IR')
          : '',
        endpointName: this.getEndpointName(log.endpoint),
        requestData: log.requestData || {},
        responseData: log.responseData || {},
        typeRequest: log.typeRequest || null,
      })),
      total,
      page,
      limit,
    };
  }

  private getEndpointName(endpoint: string): string {
    const endpointMap: Record<string, string> = {
      '/api/account/to-iban': 'تبدیل حساب به شبا',
      '/api/iban/inquiry': 'استعلام شبا',
      '/api/card/inquiry': 'استعلام کارت',
      '/api/card/to-account': 'تبدیل کارت به حساب',
      '/api/card/to-iban': 'تبدیل کارت به شبا',
      '/api/availability/card-to-iban': 'بررسی دسترسی',
      '/api/matching/iban/national-code': 'تطبیق شبا با کد ملی',
      '/api/matching/iban/name': 'تطبیق شبا با نام',
      '/api/matching/card/name': 'تطبیق کارت با نام',
      '/api/matching/account/name': 'تطبیق حساب با نام',
      '/api/matching/card/national-code': 'تطبیق کارت با کد ملی',
      '/api/matching/mobile/national-code': 'تطبیق موبایل با کد ملی',
      '/api/postal/inquiry': 'استعلام کد پستی',
      '/api/identity/similarity': 'بررسی شباهت هویت',
      '/api/identity/inquiry': 'استعلام هویت',
      '/api/report/balance': 'گزارش تراز',
    };

    return endpointMap[endpoint] || endpoint;
  }
}

