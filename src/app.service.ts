import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './auth/schemas/user.schema';
import { RequestLog } from './schema/request-log.schema';
import { ApiKey } from './schema/api-key.schema';

@Injectable()
export class AppService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(RequestLog.name) private readonly requestLogModel: Model<RequestLog>,
    @InjectModel(ApiKey.name) private readonly apiKeyModel: Model<ApiKey>,
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getUserDashboardStats(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      return null;
    }

    const userRequestCount = await this.requestLogModel.countDocuments({
      userId: userId.toString(),
    });

    const apiKeyCount = await this.apiKeyModel.countDocuments({
      userId: userId.toString(),
    });

    return {
      wallet: user.wallet || 0,
      totalRequests: userRequestCount,
      apiKeyCount: apiKeyCount,
      apiUsage: user.apiUsage || { totalRequests: 0 },
    };
  }

  async getUserRecentRequestLogs(userId: string, limit: number = 10) {
    const requestLogs = await this.requestLogModel
      .find({ userId: userId.toString() })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean()
      .exec();

    return requestLogs.map((log: any) => ({
      ...log,
      createdAt: log.createdAt
        ? new Date(log.createdAt).toLocaleString('fa-IR')
        : '',
      endpointName: this.getEndpointName(log.endpoint),
    }));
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

  async getAdminDashboardStats() {
    const totalUsers = await this.userModel.countDocuments();
    const totalRequestLogs = await this.requestLogModel.countDocuments();
    const successfulRequests = await this.requestLogModel.countDocuments({
      success: true,
    });
    const failedRequests = await this.requestLogModel.countDocuments({
      success: false,
    });

    return {
      totalUsers,
      totalRequestLogs,
      successfulRequests,
      failedRequests,
    };
  }
}
