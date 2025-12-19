import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Request,
  Res,
  UseGuards,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { AdminGuard } from '../auth/admin.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('settings')
  async getSettings(@Res() res: Response, @Request() req: any) {
    try {
      const settings = await this.adminService.getSettings();
      const user = req.user;
      const success = req.query.success;
      const error = req.query.error;
      
      // Ensure settings is a plain object for Handlebars
      const settingsPlain = settings && typeof settings.toObject === 'function' 
        ? settings.toObject() 
        : settings;
      
      res.render('admin-settings', {
        title: 'تنظیمات - پنل مدیریت',
        user,
        role: user?.role || 'admin',
        settings: settingsPlain || {
          commission: 0,
          email: 'support@amirpay.top',
          phone: '',
          address: 'Tehran, Iran',
          privactPolicy: '',
          termsOfService: '',
        },
        success,
        error,
      });
    } catch (error: any) {
      throw new HttpException(
        error.message || 'خطا در دریافت تنظیمات',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('settings')
  async updateSettings(@Body() settingsData: any, @Res() res: Response) {
    try {
      await this.adminService.updateSettings(settingsData);
      res.redirect('/admin/settings?success=تنظیمات با موفقیت به‌روزرسانی شد');
    } catch (error: any) {
      res.redirect(`/admin/settings?error=${error.message}`);
    }
  }

  @Get('users')
  async getUsers(@Res() res: Response, @Request() req: any) {
    try {
      const users = await this.adminService.getAllUsers();
      const user = req.user;
      const success = req.query.success;
      const error = req.query.error;
      
      res.render('admin-users', {
        title: 'لیست کاربران - پنل مدیریت',
        user,
        role: user?.role || 'admin',
        users,
        success,
        error,
      });
    } catch (error: any) {
      throw new HttpException(
        error.message || 'خطا در دریافت لیست کاربران',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('users/edit/:id')
  async getEditUser(@Param('id') id: string, @Res() res: Response, @Request() req: any) {
    try {
      const userToEdit = await this.adminService.getUserById(id);
      const user = req.user;
      const error = req.query.error;
      
      res.render('admin-user-edit', {
        title: 'ویرایش کاربر - پنل مدیریت',
        user,
        role: user?.role || 'admin',
        userToEdit,
        error,
      });
    } catch (error: any) {
      res.redirect(`/admin/users?error=${encodeURIComponent(error.message || 'خطا در دریافت اطلاعات کاربر')}`);
    }
  }

  @Post('users/edit/:id')
  async updateUser(
    @Param('id') id: string,
    @Body() userData: any,
    @Res() res: Response,
  ) {
    try {
      // Convert checkbox value "on" to boolean
      // If checkbox is checked, it sends "on", if unchecked, the field is not present
      if (userData.isActive === 'on' || userData.isActive === 'true' || userData.isActive === true) {
        userData.isActive = true;
      } else if (userData.isActive === undefined || userData.isActive === null || userData.isActive === 'false' || userData.isActive === false) {
        userData.isActive = false;
      }
      
      await this.adminService.updateUser(id, userData);
      res.redirect('/admin/users?success=کاربر با موفقیت به‌روزرسانی شد');
    } catch (error: any) {
      res.redirect(`/admin/users/edit/${id}?error=${encodeURIComponent(error.message || 'خطا در به‌روزرسانی کاربر')}`);
    }
  }

  @Get('requests')
  async getRequests(@Res() res: Response, @Request() req: any) {
    try {
      const stats = await this.adminService.getRequestStats();
      const requests = await this.adminService.getAllRequests();
      const user = req.user;
      res.render('admin-requests', {
        title: 'گزارش درخواست‌ها - پنل مدیریت',
        user,
        role: user?.role || 'admin',
        requests,
        stats,
      });
    } catch (error: any) {
      throw new HttpException(
        error.message || 'خطا در دریافت گزارش درخواست‌ها',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Get('services')
  async getServices(@Res() res: Response, @Request() req: any) {
    try {
      const services = await this.adminService.getAllProviderServices();
      const user = req.user;
      const success = req.query.success;
      const error = req.query.error;
      
      res.render('admin-services', {
        title: 'لیست سرویس ها - پنل مدیریت',
        user,
        role: user?.role || 'admin',
        services,
        success,
        error,
      });
    } catch (error: any) {
      throw new HttpException(
        error.message || 'خطا در دریافت لیست سرویس ها',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  @Post('services')
  async createService(@Body() serviceData: any, @Res() res: Response) {
    try {
      // Convert checkbox value "on" to boolean
      if (serviceData.status === 'on' || serviceData.status === 'true' || serviceData.status === true) {
        serviceData.status = true;
      } else {
        serviceData.status = false;
      }
      
      await this.adminService.createProviderService(serviceData);
      res.redirect('/admin/services?success=سرویس با موفقیت ایجاد شد');
    } catch (error: any) {
      res.redirect(`/admin/services?error=${encodeURIComponent(error.message || 'خطا در ایجاد سرویس')}`);
    }
  }
}

