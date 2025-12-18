import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../auth/schemas/user.schema';
import { Setting } from '../schema/setting.schema';
import { RequestLog } from '../schema/request-log.schema';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Setting.name) private readonly settingModel: Model<Setting>,
    @InjectModel(RequestLog.name) private readonly requestLogModel: Model<RequestLog>,
  ) {}

  async getSettings(): Promise<any> {
    let settings = await this.settingModel.findOne().lean();
    if (!settings) {
      settings = await this.settingModel.create({
        commission: 0,
        email: 'support@amirpay.top',
        phone: 'support@amirpay.top',
        address: 'Tehran, Iran',
        privactPolicy: '',
        termsOfService: '',
      });
      // Convert to plain object if it's a Mongoose document
      settings = settings.toObject ? settings.toObject() : settings;
    }
    // Ensure it's a plain object (not a Mongoose document)
    return settings;
  }

  async updateSettings(settingsData: any): Promise<Setting> {
    let settings = await this.settingModel.findOne();
    
    // Ensure all required fields have default values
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
    
    // Populate user information manually and format dates
    const requestsWithUsers = await Promise.all(
      requests.map(async (request: any) => {
        const user = await this.userModel.findById(request.userId).select('username email').lean();
        const createdAt = request.createdAt ? new Date(request.createdAt).toLocaleDateString('fa-IR') : '';
        return {
          ...request,
          userId: user || { _id: request.userId, username: 'Unknown', email: '' },
          createdAt,
          requestData: request.requestData || {},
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
}

