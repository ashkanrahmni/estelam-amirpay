import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    if (err || !user) {
      if (info?.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Token has expired');
      }
      if (info?.name === 'JsonWebTokenError') {
        // Log more details about the error
        const message = info?.message || 'Invalid token';
        throw new UnauthorizedException(`Invalid token: ${message}`);
      }
      if (info?.name === 'NotBeforeError') {
        throw new UnauthorizedException('Token not active');
      }
      if (info?.message === 'No auth token') {
        throw new UnauthorizedException('No token provided');
      }
      throw err || new UnauthorizedException(`Authentication failed: ${info?.message || 'Unknown error'}`);
    }
    return user;
  }
}

