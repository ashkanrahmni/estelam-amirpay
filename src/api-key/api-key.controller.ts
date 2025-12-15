import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Request,
  Res,
  UseGuards,
  Param,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiKeyService } from './api-key.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('dashboard/api-keys')
@UseGuards(JwtAuthGuard)
export class ApiKeyController {
  constructor(private readonly apiKeyService: ApiKeyService) {}

  @Get()
  async getApiKeysPage(@Request() req: any, @Res() res: Response) {
    const user = req.user;
    const userId = user?._id || user?.id;

    try {
      const apiKeys = await this.apiKeyService.getUserApiKeys(userId.toString());

      res.render('api-keys', {
        title: 'API Keys - سرویس استعلام امیر پی',
        user: user,
        role: user?.role || 'user',
        apiKeys: apiKeys.map((key: any) => ({
          ...key,
          createdAt: key.createdAt
            ? new Date(key.createdAt).toLocaleString('fa-IR')
            : '',
          lastUsedAt: key.lastUsedAt
            ? new Date(key.lastUsedAt).toLocaleString('fa-IR')
            : null,
        })),
      });
    } catch (error: any) {
      res.render('api-keys', {
        title: 'API Keys - سرویس استعلام امیر پی',
        user: user,
        role: user?.role || 'user',
        apiKeys: [],
        error: error.message || 'خطا در بارگذاری API Keys',
      });
    }
  }

  @Post('generate')
  async generateApiKey(@Request() req: any, @Res() res: Response) {
    const user = req.user;
    const userId = user?._id || user?.id;

    try {
      const { name } = req.body;
      const apiKey = await this.apiKeyService.createApiKey(
        userId.toString(),
        name,
      );

      const apiKeys = await this.apiKeyService.getUserApiKeys(userId.toString());

      res.render('api-keys', {
        title: 'API Keys - سرویس استعلام امیر پی',
        user: user,
        role: user?.role || 'user',
        newToken: apiKey.token,
        success: 'API Key با موفقیت ایجاد شد',
        apiKeys: apiKeys.map((key: any) => ({
          ...key,
          createdAt: key.createdAt
            ? new Date(key.createdAt).toLocaleString('fa-IR')
            : '',
          lastUsedAt: key.lastUsedAt
            ? new Date(key.lastUsedAt).toLocaleString('fa-IR')
            : null,
        })),
      });
    } catch (error: any) {
      const apiKeys = await this.apiKeyService.getUserApiKeys(userId.toString());
      res.render('api-keys', {
        title: 'API Keys - سرویس استعلام امیر پی',
        user: user,
        role: user?.role || 'user',
        apiKeys: apiKeys.map((key: any) => ({
          ...key,
          createdAt: key.createdAt
            ? new Date(key.createdAt).toLocaleString('fa-IR')
            : '',
          lastUsedAt: key.lastUsedAt
            ? new Date(key.lastUsedAt).toLocaleString('fa-IR')
            : null,
        })),
        error: error.message || 'خطا در ایجاد API Key',
      });
    }
  }

  @Post(':id/delete')
  async deleteApiKey(
    @Param('id') id: string,
    @Request() req: any,
    @Res() res: Response,
  ) {
    const user = req.user;
    const userId = user?._id || user?.id;

    try {
      await this.apiKeyService.deleteApiKey(id, userId.toString());
      
      // Get updated API keys list
      const apiKeys = await this.apiKeyService.getUserApiKeys(userId.toString());

      res.render('api-keys', {
        title: 'API Keys - سرویس استعلام امیر پی',
        user: user,
        role: user?.role || 'user',
        success: 'API Key با موفقیت حذف شد',
        apiKeys: apiKeys.map((key: any) => ({
          ...key,
          createdAt: key.createdAt
            ? new Date(key.createdAt).toLocaleString('fa-IR')
            : '',
          lastUsedAt: key.lastUsedAt
            ? new Date(key.lastUsedAt).toLocaleString('fa-IR')
            : null,
        })),
      });
    } catch (error: any) {
      const apiKeys = await this.apiKeyService.getUserApiKeys(userId.toString());
      res.render('api-keys', {
        title: 'API Keys - سرویس استعلام امیر پی',
        user: user,
        role: user?.role || 'user',
        apiKeys: apiKeys.map((key: any) => ({
          ...key,
          createdAt: key.createdAt
            ? new Date(key.createdAt).toLocaleString('fa-IR')
            : '',
          lastUsedAt: key.lastUsedAt
            ? new Date(key.lastUsedAt).toLocaleString('fa-IR')
            : null,
        })),
        error: error.message || 'خطا در حذف API Key',
      });
    }
  }
}

