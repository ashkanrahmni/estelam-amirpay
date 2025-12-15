import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { ApiKey } from '../schema/api-key.schema';
import { User } from '../auth/schemas/user.schema';

@Injectable()
export class ApiKeyService {
  private readonly logger = new Logger(ApiKeyService.name);

  constructor(
    @InjectModel(ApiKey.name) private readonly apiKeyModel: Model<ApiKey>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Generate JWT token for user
   * @param userId User ID
   * @returns JWT token string
   */
  async generateJwtToken(userId: string): Promise<string> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const payload = {
      sub: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
    };

    return this.jwtService.sign(payload);
  }

  /**
   * Create a new API key for a user using JWT token
   * @param userId User ID
   * @param name Optional name for the API key
   * @returns Created API key
   */
  async createApiKey(userId: string, name?: string): Promise<ApiKey> {
    try {
      // Generate JWT token for the user
      const token = await this.generateJwtToken(userId);
      
      const apiKey = await this.apiKeyModel.create({
        userId,
        token,
        name: name || `API Key ${new Date().toLocaleDateString('fa-IR')}`,
        isActive: true,
      });

      this.logger.log(`API key (JWT) created for user ${userId}`);
      return apiKey;
    } catch (error: any) {
      this.logger.error(`Failed to create API key: ${error.message}`);
      throw new Error(`Failed to create API key: ${error.message}`);
    }
  }

  /**
   * Get all API keys for a user
   * @param userId User ID
   * @returns Array of API keys
   */
  async getUserApiKeys(userId: string): Promise<any[]> {
    return this.apiKeyModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }


  async getApiKeyByToken(token: string): Promise<any | null> {
    return this.apiKeyModel.findOne({ token, isActive: true }).lean().exec();
  }


  async updateApiKey(id: string, updateData: Partial<ApiKey>): Promise<ApiKey> {
    const apiKey = await this.apiKeyModel.findByIdAndUpdate(id, updateData, {
      new: true,
    });
    if (!apiKey) {
      throw new Error('API key not found');
    }
    return apiKey;
  }


  async deleteApiKey(id: string, userId: string): Promise<ApiKey> {
    const apiKey = await this.apiKeyModel.findOneAndDelete({
      _id: id,
      userId,
    });
    if (!apiKey) {
      throw new Error('API key not found or access denied');
    }
    return apiKey;
  }

  async recordUsage(token: string): Promise<void> {
    await this.apiKeyModel.updateOne(
      { token },
      { lastUsedAt: new Date() },
    );
  }

  /**
   * Set error for API key
   * @param id API key ID
   * @param error Error message
   */
  async setError(id: string, error: string): Promise<void> {
    await this.apiKeyModel.findByIdAndUpdate(id, { error });
  }
}

