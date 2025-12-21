import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RequestLog } from '../schema/request-log.schema';

export interface SaveRequestLogOptions {
  userId: string;
  endpoint: string;
  method: string;
  requestData?: any;
  responseData?: any;
  success: boolean;
  errorMessage?: string;
  ipAddress?: string;
  userAgent?: string;
  cost?: number;
  typeRequest?: string;
}

@Injectable()
export class RequestLogService {
  private readonly logger = new Logger(RequestLogService.name);
  private readonly MAX_LOGS_PER_USER = 500; 

  constructor(
    @InjectModel(RequestLog.name)
    private readonly requestLogModel: Model<RequestLog>,
  ) {}


  async saveRequest(options: SaveRequestLogOptions): Promise<void> {
    try {
      let typeRequest = options.typeRequest;
      if (!typeRequest) {
        if (options.responseData && options.responseData.cached === true) {
          typeRequest = 'local';
        } else {
          typeRequest = 'local';
        }
      }
      
      await this.requestLogModel.create({
        userId: options.userId,
        endpoint: options.endpoint,
        method: options.method,
        requestData: options.requestData || {},
        responseData: options.responseData || {},
        success: options.success,
        errorMessage: options.errorMessage,
        ipAddress: options.ipAddress,
        userAgent: options.userAgent,
        cost: options.cost || 0,
        typeRequest: typeRequest,
      });

      this.cleanupOldLogs(options.userId).catch((error) => {
        this.logger.warn(
          `Failed to cleanup old logs for user ${options.userId}: ${error.message}`,
        );
      });
    } catch (error: any) {
      this.logger.error(
        `Failed to save request log for user ${options.userId}: ${error.message}`,
        error.stack,
      );
      if (error.code) {
        this.logger.error(`Error code: ${error.code}`);
      }
      if (error.name) {
        this.logger.error(`Error name: ${error.name}`);
      }
    }
  }


  private async cleanupOldLogs(userId: string): Promise<void> {
    try {
      const totalLogs = await this.requestLogModel.countDocuments({
        userId: userId.toString(),
      });

      if (totalLogs > this.MAX_LOGS_PER_USER) {
        const logsToDelete = totalLogs - this.MAX_LOGS_PER_USER;
        
        const oldestLogs = await this.requestLogModel
          .find({ userId: userId.toString() })
          .sort({ createdAt: 1 }) // Sort by oldest first
          .limit(logsToDelete)
          .select('_id')
          .lean()
          .exec();

        if (oldestLogs.length > 0) {
          const idsToDelete = oldestLogs.map((log) => log._id);
          const deleteResult = await this.requestLogModel.deleteMany({
            _id: { $in: idsToDelete },
          });
          
          this.logger.log(
            `Cleaned up ${deleteResult.deletedCount} old logs for user ${userId}`,
          );
        }
      }
    } catch (error: any) {
      this.logger.error(
        `Error cleaning up old logs for user ${userId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }


  getIpAddress(req: any): string {
    const isIPv4 = (ip: string): boolean => {
      return /^(\d{1,3}\.){3}\d{1,3}$/.test(ip);
    };

    const normalizeIP = (ip: string): string => {
      if (ip === '::1' || ip === '::ffff:127.0.0.1') {
        return '127.0.0.1';
      }
      if (ip.startsWith('::ffff:')) {
        return ip.replace('::ffff:', '');
      }
      return ip;
    };

    const forwardedFor = req.headers?.['x-forwarded-for'];
    if (forwardedFor) {
      const ips = forwardedFor.split(',').map((ip: string) => ip.trim());
      for (const ip of ips) {
        const normalized = normalizeIP(ip);
        if (isIPv4(normalized)) {
          return normalized;
        }
      }
    }

    const realIp = req.headers?.['x-real-ip'];
    if (realIp) {
      const normalized = normalizeIP(realIp);
      if (isIPv4(normalized)) {
        return normalized;
      }
    }

    if (req.ip) {
      const normalized = normalizeIP(req.ip);
      if (isIPv4(normalized)) {
        return normalized;
      }
    }

    const connectionIp = req.connection?.remoteAddress || req.socket?.remoteAddress;
    if (connectionIp) {
      const normalized = normalizeIP(connectionIp);
      if (isIPv4(normalized)) {
        return normalized;
      }
    }

    if (req.ip) {
      return normalizeIP(req.ip);
    }

    return 'unknown';
  }


  getUserAgent(req: any): string {
    return req.headers?.['user-agent'] || 'unknown';
  }
}

