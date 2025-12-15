import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('کاربر مجاز نیست');
    }

    if (user.role !== 'admin') {
      throw new ForbiddenException('این دسترسی برای شما مجاز نیست');
    }

    return true;
  }
}

