import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../auth/schemas/user.schema';
import { Setting } from '../schema/setting.schema';
import { RequestLog } from '../schema/request-log.schema';
import { ProviderService } from '../schema/provider-service.schema';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Setting.name) private readonly settingModel: Model<Setting>,
    @InjectModel(RequestLog.name) private readonly requestLogModel: Model<RequestLog>,
    @InjectModel(ProviderService.name) private readonly providerServiceModel: Model<ProviderService>,
  ) {}

  async getSettings(): Promise<any> {
    let settings = await this.settingModel.findOne().lean();
    if (!settings) {
      settings = await this.settingModel.create({
        commission: 0,
        email: 'info@amirpay.top',
        phone: 'info@amirpay.top',
        address: 'Tehran, Iran',
        privactPolicy: '',
        termsOfService: '',
      });
      settings = settings.toObject ? settings.toObject() : settings;
    }
    return settings;
  }

  async updateSettings(settingsData: any): Promise<Setting> {
    let settings = await this.settingModel.findOne();
    
    const updateData: any = {
      commission: settingsData.commission ?? 0,
      email: settingsData.email ?? 'support@amirpay.top',
      phone: settingsData.phone ?? '',
      address: settingsData.address ?? '',
      privactPolicy: settingsData.privactPolicy ?? '',
      termsOfService: settingsData.termsOfService ?? '',
    };
    
    if (!settings) {
      settings = await this.settingModel.create(updateData);
    } else {
      Object.assign(settings, updateData);
      await settings.save();
    }
    return settings;
  }

  async getAllUsers(): Promise<any[]> {
    return this.userModel.find().select('-password').lean().exec();
  }

  async getUserById(id: string): Promise<any> {
    const user = await this.userModel.findById(id).select('-password').lean().exec();
    if (!user) {
      throw new Error('کاربر یافت نشد');
    }
    return user;
  }

  async updateUser(id: string, userData: any): Promise<User> {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new Error('کاربر یافت نشد');
    }
    Object.assign(user, userData);
    return user.save();
  }

  async getAllRequests(limit: number = 1000): Promise<any[]> {
    const requests = await this.requestLogModel
      .find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean()
      .exec();
    
    const requestsWithUsers = await Promise.all(
      requests.map(async (request: any) => {
        const user = await this.userModel.findById(request.userId).select('username email').lean();
        const createdAt = request.createdAt ? new Date(request.createdAt).toLocaleDateString('fa-IR') : '';
        return {
          ...request,
          userId: user || { _id: request.userId, username: 'Unknown', email: '' },
          createdAt,
          requestData: request.requestData || {},
          responseData: request.responseData || {},
          typeRequest: request.typeRequest || null,
        };
      })
    );
    
    return requestsWithUsers;
  }

  async getRequestStats(): Promise<any> {
    const totalRequests = await this.requestLogModel.countDocuments();
    const successfulRequests = await this.requestLogModel.countDocuments({ success: true });
    const failedRequests = await this.requestLogModel.countDocuments({ success: false });
    const totalCost = await this.requestLogModel.aggregate([
      { $group: { _id: null, total: { $sum: '$cost' } } },
    ]);
    
    const requestsByEndpoint = await this.requestLogModel.aggregate([
      { $group: { _id: '$endpoint', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    return {
      totalRequests,
      successfulRequests,
      failedRequests,
      totalCost: totalCost[0]?.total || 0,
      requestsByEndpoint,
    };
  }

  async getAllProviderServices(): Promise<any[]> {
    return this.providerServiceModel.find().lean().exec();
  }

  async getProviderServiceById(id: string): Promise<any> {
    const service = await this.providerServiceModel.findById(id).lean().exec();
    if (!service) {
      throw new Error('سرویس یافت نشد');
    }
    return service;
  }

  async createProviderService(serviceData: any): Promise<ProviderService> {
    return this.providerServiceModel.create(serviceData);
  }

  async updateProviderService(id: string, serviceData: any): Promise<ProviderService> {
    const service = await this.providerServiceModel.findById(id);
    if (!service) {
      throw new Error('سرویس یافت نشد');
    }
    Object.assign(service, serviceData);
    return service.save();
  }

  async deleteProviderService(id: string): Promise<void> {
    const result = await this.providerServiceModel.findByIdAndDelete(id);
    if (!result) {
      throw new Error('سرویس یافت نشد');
    }
  }
}

