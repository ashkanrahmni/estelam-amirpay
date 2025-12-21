import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { User } from './schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SmsService } from '../sms/sms.service';
import * as bcrypt from 'bcryptjs';
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly jwtService: JwtService,
    private readonly smsService: SmsService,
  ) { }

  async register(registerDto: RegisterDto) {
    const existingUser = await this.userModel.findOne({
      $or: [
        { username: registerDto.username },
        { phone: registerDto.phone },
        ...(registerDto.email ? [{ email: registerDto.email }] : []),
      ],
    });

    if (existingUser) {
      throw new ConflictException('نام کاربری یا شماره تلفن یا ایمیل قبلا استفاده شده است');
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const user = await this.userModel.create({
      username: registerDto.username,
      phone: registerDto.phone,
      email: registerDto.email,
      password: registerDto.password,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      company: registerDto.company,
      isActive: false, 
      verificationCode,
      verificationCodeExpiresAt,
      apiUsage: {
        totalRequests: 0,
      },
    });

    try {
      await this.smsService.sendVerificationSms({
        receptor: user.phone,
        token: verificationCode,
      });
      this.logger.log(`Verification SMS sent to ${user.phone} for registration`);
    } catch (error: any) {
      this.logger.error(
        `Failed to send SMS to ${user.phone}: ${error.message}`,
      );
    }

    return {
      success: true,
      data: {
        userId: user._id.toString(),
      },
      message: 'کد تایید ارسال شد',
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.userModel.findOne({
      $or: [
        { username: loginDto.usernameOrPhone },
        { phone: loginDto.usernameOrPhone },
      ],
    });

    if (!user) {
      throw new UnauthorizedException('نام کاربری یا شماره تلفن یا رمز عبور اشتباه است');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('حساب کاربری شما غیر فعال است');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('نام کاربری یا شماره تلفن یا رمز عبور اشتباه است');
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    user.verificationCode = verificationCode;
    user.verificationCodeExpiresAt = verificationCodeExpiresAt;
    await user.save();

    try {
      await this.smsService.sendVerificationSms({
        receptor: user.phone,
        token: verificationCode,
      });
      this.logger.log(`Verification SMS sent to ${user.phone}`);
    } catch (error: any) {
      this.logger.error(
        `Failed to send SMS to ${user.phone}: ${error.message}`,
      );

    }

    return {
      success: true,
      data: {
        userId: user._id.toString(),
      },
      message: 'کد تایید ارسال شد',
    };
  }

  async verifyCode(userId: string, code: string) {
    const user = await this.userModel.findById(userId);

    if (!user) {
      throw new UnauthorizedException('کاربر یافت نشد');
    }

    if (!user.verificationCode || user.verificationCode !== code) {
      throw new UnauthorizedException('کد تایید نامعتبر است');
    }

    if (!user.verificationCodeExpiresAt || user.verificationCodeExpiresAt < new Date()) {
      throw new UnauthorizedException('کد تایید منقضی شده است');
    }

    user.verificationCode = undefined;
    user.verificationCodeExpiresAt = undefined;
    user.isActive = true;
    user.apiUsage.lastRequestAt = new Date();
    await user.save();

    const payload = {
      sub: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
    };

    const token = this.jwtService.sign(payload);

    return {
      success: true,
      data: {
        token,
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
      message: 'ورود با موفقیت انجام شد',
    };
  }

  async validateUser(userId: string): Promise<User | null> {
    const user = await this.userModel.findById(userId);
    if (!user || !user.isActive) {
      return null;
    }
    return user;
  }

  async incrementApiUsage(userId: string) {
    await this.userModel.findByIdAndUpdate(userId, {
      $inc: { 'apiUsage.totalRequests': 1 },
      $set: { 'apiUsage.lastRequestAt': new Date() },
    });
  }

  async getUserById(userId: string): Promise<User | null> {
    return await this.userModel.findById(userId);
  }

  async resendVerificationCode(userId: string) {
    const user = await this.userModel.findById(userId);

    if (!user) {
      throw new UnauthorizedException('کاربر یافت نشد');
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    user.verificationCode = verificationCode;
    user.verificationCodeExpiresAt = verificationCodeExpiresAt;
    await user.save();

    try {
      await this.smsService.sendVerificationSms({
        receptor: user.phone,
        token: verificationCode,
      });
      this.logger.log(`Verification SMS resent to ${user.phone}`);
    } catch (error: any) {
      this.logger.error(
        `Failed to resend SMS to ${user.phone}: ${error.message}`,
      );
      throw new UnauthorizedException('خطا در ارسال پیامک');
    }

    return {
      success: true,
      message: 'کد تایید مجدد ارسال شد',
    };
  }

  async forgotPassword(usernameOrPhone: string) {
    const user = await this.userModel.findOne({
      $or: [
        { username: usernameOrPhone },
        { phone: usernameOrPhone },
      ],
    });

    if (!user) {
      throw new UnauthorizedException('کاربری با این نام کاربری یا شماره تلفن یافت نشد');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('حساب کاربری شما غیر فعال است');
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    user.verificationCode = verificationCode;
    user.verificationCodeExpiresAt = verificationCodeExpiresAt;
    await user.save();

    try {
      await this.smsService.sendVerificationSms({
        receptor: user.phone,
        token: verificationCode,
      });
      this.logger.log(`Password reset SMS sent to ${user.phone}`);
    } catch (error: any) {
      this.logger.error(
        `Failed to send SMS to ${user.phone}: ${error.message}`,
      );
      throw new UnauthorizedException('خطا در ارسال پیامک');
    }

    return {
      success: true,
      data: {
        userId: user._id.toString(),
      },
      message: 'کد تایید برای بازنشانی رمز عبور ارسال شد',
    };
  }

  async resetPassword(userId: string, code: string, newPassword: string) {
    const user = await this.userModel.findById(userId);

    if (!user) {
      throw new UnauthorizedException('کاربر یافت نشد');
    }

    if (!user.verificationCode || user.verificationCode !== code) {
      throw new UnauthorizedException('کد تایید نامعتبر است');
    }

    if (!user.verificationCodeExpiresAt || user.verificationCodeExpiresAt < new Date()) {
      throw new UnauthorizedException('کد تایید منقضی شده است');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and clear verification code
    user.password = hashedPassword;
    user.verificationCode = undefined;
    user.verificationCodeExpiresAt = undefined;
    await user.save();

    this.logger.log(`Password reset successful for user ${user._id}`);

    return {
      success: true,
      message: 'رمز عبور با موفقیت تغییر یافت',
    };
  }
}

