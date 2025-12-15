import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

export interface SendSmsOptions {
  receptor: string;
  token: string;
  template?: string;
}

export interface KavenegarResponse {
  return: {
    status: number;
    message: string;
  };
  entries?: Array<{
    messageid: number;
    message: string;
    status: number;
    statustext: string;
    sender: string;
    receptor: string;
    date: number;
    cost: number;
  }>;
}

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'http://api.kavenegar.com/v1';
  private readonly defaultTemplate = 'verify-app-ttwt';
  private readonly axiosInstance: AxiosInstance;

  constructor() {
    this.apiKey =
      process.env.KAVENEGAR_API_KEY ||
      '7167457050423936767348455667563575324177526E2B4168427354784C7841784A4C574C794A6C534F4D3D';

    this.axiosInstance = axios.create({
      baseURL: `${this.baseUrl}/${this.apiKey}`,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async sendVerificationSms(options: SendSmsOptions): Promise<KavenegarResponse> {
    const { receptor, token, template = this.defaultTemplate } = options;

    try {
      const response = await this.axiosInstance.get<KavenegarResponse>(
        '/verify/lookup.json',
        {
          params: {
            receptor,
            template,
            token,
          },
        },
      );

      if (response.data.return.status === 200) {
        this.logger.log(
          `SMS sent successfully to ${receptor} with code ${token}`,
        );
      } else {
        this.logger.warn(
          `SMS sending failed: ${response.data.return.message}`,
        );
      }

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Failed to send SMS to ${receptor}: ${error.message}`,
        error.stack,
      );
      throw new Error(`Failed to send SMS: ${error.message}`);
    }
  }


  async sendSimpleSms(
    receptor: string,
    message: string,
    sender?: string,
  ): Promise<KavenegarResponse> {
    try {
      const response = await this.axiosInstance.post<KavenegarResponse>(
        '/sms/send.json',
        {
          receptor,
          message,
          sender: sender || '1000642562',
        },
      );

      if (response.data.return.status === 200) {
        this.logger.log(`SMS sent successfully to ${receptor}`);
      }

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Failed to send SMS to ${receptor}: ${error.message}`,
        error.stack,
      );
      throw new Error(`Failed to send SMS: ${error.message}`);
    }
  }
}

