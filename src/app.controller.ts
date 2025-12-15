import { Controller, Get, Render, Request, UseGuards } from '@nestjs/common';
import { AppService } from './app.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Render('main')
  getLanding() {
    return {
      title: 'سرویس استعلام امیر پی - API های استعلام و تطبیق اطلاعات',
      body: 'landing',
    };
  }

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @Render('main')
  async getDashboard(@Request() req: any) {
    const user = req.user;
    const userCookie = req.cookies?.user ? JSON.parse(req.cookies.user) : null;
    const currentUser = user || userCookie;
    const role = currentUser?.role || 'user';
    const userId = currentUser?._id || currentUser?.id;

    let stats = null;
    let recentRequestLogs = [];
    
    if (role === 'admin') {
      stats = await this.appService.getAdminDashboardStats();
    } else {
      stats = await this.appService.getUserDashboardStats(userId);
      recentRequestLogs = await this.appService.getUserRecentRequestLogs(userId, 10);
    }
    
    return {
      title: 'داشبورد - سرویس استعلام امیر پی',
      body: 'dashboard',
      user: currentUser,
      role: role,
      stats: stats,
      recentRequestLogs: recentRequestLogs,
    };
  }
}
