import {
  Controller,
  Post,
  Get,
  Body,
  Request,
  Res,
  HttpException,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Response } from 'express';
import type { Response as ExpressResponse } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Get('login')
  showLogin(@Res() res: ExpressResponse, @Request() req: any) {
    const success = req.query?.success;
    res.render('main', {
      title: 'ورود به سیستم - سرویس استعلام امیر پی',
      body: 'login',
      error: null,
      success: success || null,
      query: req.query,
    });
  }

  @Post('login')
  async login(
    @Res() res: ExpressResponse,
    @Body('usernameOrPhone') usernameOrPhone: string,
    @Body('password') password: string,
  ) {
    try {
      const loginDto: LoginDto = { usernameOrPhone, password };
      const result = await this.authService.login(loginDto);
      
      if (result.success) {
        res.cookie('pendingUserId', result.data.userId, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 10 * 60 * 1000, 
        });
        
        res.redirect('/auth/verify');
      }
    } catch (error: any) {
      res.render('main', {
        title: 'ورود به سیستم - سرویس استعلام امیر پی',
        body: 'login',
        error: error.message || 'خطا در ورود به سیستم',
        success: null,
      });
    }
  }

  @Get('verify')
  async showVerify(@Res() res: ExpressResponse, @Request() req: any) {
    const pendingUserId = req.cookies?.pendingUserId;
    if (!pendingUserId) {
      return res.redirect('/auth/login');
    }
    
    // Get user phone number for display
    const user = await this.authService.getUserById(pendingUserId);
    const phone = user?.phone || '';
    
    res.render('main', {
      title: 'تایید هویت - سرویس استعلام امیر پی',
      body: 'verify',
      error: null,
      success: null,
      phone: phone,
    });
  }

  @Post('verify')
  async verify(
    @Res() res: ExpressResponse,
    @Request() req: any,
    @Body('verificationCode') verificationCode: string,
  ) {
    try {
      const pendingUserId = req.cookies?.pendingUserId;
      
      if (!pendingUserId) {
        return res.render('main', {
          title: 'تایید هویت - سرویس استعلام امیر پی',
          body: 'verify',
          error: 'لطفا دوباره وارد شوید',
          success: null,
        });
      }

      if (!verificationCode || verificationCode.length !== 6) {
        return res.render('main', {
          title: 'تایید هویت - سرویس استعلام امیر پی',
          body: 'verify',
          error: 'کد تایید باید 6 رقم باشد',
          success: null,
        });
      }

      const result = await this.authService.verifyCode(pendingUserId, verificationCode);
      
      if (result.success) {
        // Clear pending userId cookie
        res.clearCookie('pendingUserId');
        
        // Set token and user cookies
        res.cookie('token', result.data.token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });
        
        res.cookie('user', JSON.stringify(result.data.user), {
          httpOnly: false,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        
        res.redirect('/dashboard');
      }
    } catch (error: any) {
      res.render('main', {
        title: 'تایید هویت - سرویس استعلام امیر پی',
        body: 'verify',
        error: error.message || 'کد تایید نامعتبر است',
        success: null,
      });
    }
  }

  @Get('register')
  showRegister(@Res() res: ExpressResponse) {
    res.render('main', {
      title: 'ثبت نام - سرویس استعلام امیر پی',
      body: 'register',
      error: null,
      success: null,
    });
  }

  @Post('register')
  async register(
    @Res() res: ExpressResponse,
    @Body('username') username: string,
    @Body('phone') phone: string,
    @Body('email') email: string | undefined,
    @Body('password') password: string,
    @Body('confirmPassword') confirmPassword: string,
    @Body('firstName') firstName: string | undefined,
    @Body('lastName') lastName: string | undefined,
    @Body('company') company: string | undefined,
  ) {
    try {
      if (password !== confirmPassword) {
        res.render('main', {
          title: 'ثبت نام - سرویس استعلام امیر پی',
          body: 'register',
          error: 'رمزهای عبور مطابقت ندارند',
          success: null,
        });
        return;
      }

      if (password && password.length < 6) {
        res.render('main', {
          title: 'ثبت نام - دسکی',
          body: 'register',
          error: 'رمز عبور باید حداقل 6 کاراکتر باشد',
          success: null,
        });
        return;
      }

      const registerDto: RegisterDto = {
        username,
        phone,
        email: email || undefined,
        password,
        firstName,
        lastName,
        company,
      };

      const result = await this.authService.register(registerDto);
      
      if (result.success) {
        // Store pending userId in cookie (same as login flow)
        res.cookie('pendingUserId', result.data.userId, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 10 * 60 * 1000, // 10 minutes
        });
        
        // Redirect to verify screen
        res.redirect('/auth/verify');
      }
    } catch (error: any) {
      res.render('main', {
        title: 'ثبت نام - سرویس استعلام امیر پی',
        body: 'register',
        error: error.message || 'خطا در ثبت نام',
        success: null,
      });
    }
  }

  // Keep API endpoints for programmatic access
  @Post('api/register')
  @ApiOperation({
    summary: 'Register new user (API)',
    description: 'Create a new user account and receive JWT token',
  })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
  })
  @ApiResponse({
    status: 409,
    description: 'Username or email already exists',
  })
  @ApiBody({ type: RegisterDto })
  async registerApi(@Body() registerDto: RegisterDto) {
    try {
      return await this.authService.register(registerDto);
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: error.message,
        },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('api/login')
  @ApiOperation({
    summary: 'Login user (API)',
    description: 'Authenticate user and receive JWT token',
  })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials',
  })
  @ApiBody({ type: LoginDto })
  async loginApi(@Body() loginDto: LoginDto) {
    try {
      return await this.authService.login(loginDto);
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: error.message,
        },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('resend-code')
  async resendCode(@Res() res: ExpressResponse, @Request() req: any) {
    try {
      const pendingUserId = req.cookies?.pendingUserId;
      
      if (!pendingUserId) {
        return res.status(400).json({
          success: false,
          error: 'لطفا دوباره وارد شوید',
        });
      }

      const result = await this.authService.resendVerificationCode(pendingUserId);
      
      if (result.success) {
        return res.json({
          success: true,
          message: 'کد تایید مجدد ارسال شد',
        });
      }
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        error: error.message || 'خطا در ارسال مجدد کد',
      });
    }
  }

  @Get('forgot-password')
  showForgotPassword(@Res() res: ExpressResponse) {
    res.render('main', {
      title: 'فراموشی رمز عبور - سرویس استعلام امیر پی',
      body: 'forgot-password',
      error: null,
      success: null,
    });
  }

  @Post('forgot-password')
  async forgotPassword(
    @Res() res: ExpressResponse,
    @Body('usernameOrPhone') usernameOrPhone: string,
  ) {
    try {
      if (!usernameOrPhone) {
        return res.render('main', {
          title: 'فراموشی رمز عبور - سرویس استعلام امیر پی',
          body: 'forgot-password',
          error: 'لطفا نام کاربری یا شماره تلفن را وارد کنید',
          success: null,
        });
      }

      const result = await this.authService.forgotPassword(usernameOrPhone);
      
      if (result.success) {
        // Store pending userId in cookie for password reset
        res.cookie('resetPasswordUserId', result.data.userId, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: 10 * 60 * 1000, // 10 minutes
        });
        
        res.redirect('/auth/reset-password');
      }
    } catch (error: any) {
      res.render('main', {
        title: 'فراموشی رمز عبور - سرویس استعلام امیر پی',
        body: 'forgot-password',
        error: error.message || 'خطا در ارسال کد تایید',
        success: null,
      });
    }
  }

  @Get('reset-password')
  async showResetPassword(@Res() res: ExpressResponse, @Request() req: any) {
    const resetPasswordUserId = req.cookies?.resetPasswordUserId;
    if (!resetPasswordUserId) {
      return res.redirect('/auth/forgot-password');
    }
    
    // Get user phone number for display
    const user = await this.authService.getUserById(resetPasswordUserId);
    const phone = user?.phone || '';
    
    res.render('main', {
      title: 'بازنشانی رمز عبور - سرویس استعلام امیر پی',
      body: 'reset-password',
      error: null,
      success: null,
      phone: phone,
    });
  }

  @Post('reset-password')
  async resetPassword(
    @Res() res: ExpressResponse,
    @Request() req: any,
    @Body('verificationCode') verificationCode: string,
    @Body('newPassword') newPassword: string,
    @Body('confirmPassword') confirmPassword: string,
  ) {
    try {
      const resetPasswordUserId = req.cookies?.resetPasswordUserId;
      
      if (!resetPasswordUserId) {
        return res.render('main', {
          title: 'بازنشانی رمز عبور - سرویس استعلام امیر پی',
          body: 'reset-password',
          error: 'لطفا دوباره درخواست بازنشانی رمز عبور دهید',
          success: null,
        });
      }

      if (!verificationCode || verificationCode.length !== 6) {
        return res.render('main', {
          title: 'بازنشانی رمز عبور - سرویس استعلام امیر پی',
          body: 'reset-password',
          error: 'کد تایید باید 6 رقم باشد',
          success: null,
        });
      }

      if (!newPassword || newPassword.length < 6) {
        return res.render('main', {
          title: 'بازنشانی رمز عبور - سرویس استعلام امیر پی',
          body: 'reset-password',
          error: 'رمز عبور باید حداقل 6 کاراکتر باشد',
          success: null,
        });
      }

      if (newPassword !== confirmPassword) {
        return res.render('main', {
          title: 'بازنشانی رمز عبور - سرویس استعلام امیر پی',
          body: 'reset-password',
          error: 'رمزهای عبور مطابقت ندارند',
          success: null,
        });
      }

      const result = await this.authService.resetPassword(
        resetPasswordUserId,
        verificationCode,
        newPassword,
      );
      
      if (result.success) {
        // Clear reset password userId cookie
        res.clearCookie('resetPasswordUserId');
        
        // Redirect to login with success message
        res.redirect('/auth/login?success=رمز عبور با موفقیت تغییر یافت');
      }
    } catch (error: any) {
      res.render('main', {
        title: 'بازنشانی رمز عبور - سرویس استعلام امیر پی',
        body: 'reset-password',
        error: error.message || 'خطا در بازنشانی رمز عبور',
        success: null,
      });
    }
  }

  @Post('resend-reset-code')
  async resendResetCode(@Res() res: ExpressResponse, @Request() req: any) {
    try {
      const resetPasswordUserId = req.cookies?.resetPasswordUserId;
      
      if (!resetPasswordUserId) {
        return res.status(400).json({
          success: false,
          error: 'لطفا دوباره درخواست بازنشانی رمز عبور دهید',
        });
      }

      const result = await this.authService.resendVerificationCode(resetPasswordUserId);
      
      if (result.success) {
        return res.json({
          success: true,
          message: 'کد تایید مجدد ارسال شد',
        });
      }
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        error: error.message || 'خطا در ارسال مجدد کد',
      });
    }
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get current user',
    description: 'Get authenticated user information',
  })
  @ApiResponse({
    status: 200,
    description: 'User information retrieved successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  async getCurrentUser(@Request() req) {
    try {
      const user = await this.authService.validateUser(req.user._id);
      if (!user) {
        throw new HttpException('User not found', HttpStatus.NOT_FOUND);
      }
      return {
        success: true,
        data: {
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            company: user.company,
            role: user.role,
            apiUsage: user.apiUsage,
          },
        },
      };
    } catch (error: any) {
      throw new HttpException(
        {
          success: false,
          error: error.message,
          message: error.message,
        },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}

