import {
  Controller,
  Get,
  Request,
  Res,
  UseGuards,
  Query,
} from '@nestjs/common';
import { Response } from 'express';
import { RequestsService } from './requests.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('dashboard/requests')
@UseGuards(JwtAuthGuard)
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Get()
  async getRequestsPage(@Request() req: any, @Res() res: Response) {
    const user = req.user;
    const userId = user?._id || user?.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    try {
      const result = await this.requestsService.getUserRequestLogs(
        userId.toString(),
        page,
        limit,
      );

      res.render('requests', {
        title: 'لیست درخواست ها - سرویس استعلام امیر پی',
        user: user,
        role: user?.role || 'user',
        requestLogs: result.requestLogs,
        totalRequests: result.total,
        currentPage: page,
        totalPages: Math.ceil(result.total / limit),
        limit: limit,
      });
    } catch (error: any) {
      res.render('requests', {
        title: 'لیست درخواست ها - سرویس استعلام امیر پی',
        user: user,
        role: user?.role || 'user',
        requestLogs: [],
        totalRequests: 0,
        currentPage: 1,
        totalPages: 1,
        limit: limit,
        error: error.message || 'خطا در بارگذاری درخواست ها',
      });
    }
  }
}

