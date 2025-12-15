import axios, { AxiosInstance, AxiosRequestConfig, AxiosHeaders } from 'axios';
import { TokenDto, JibitClientOptions, RefreshTokenDto } from './common';

export abstract class BaseJibitClient {
  private readonly BASE_URL = 'https://napi.jibit.ir/ide';
  private readonly client: AxiosInstance;
  private accessToken = '';
  private refreshToken = '';
  private lastLogin: Date = new Date();

  constructor(
    private readonly apiKey: string,
    private readonly secretKey: string,
    private readonly options?: JibitClientOptions
  ) {
    this.client = axios.create({
      baseURL: options?.baseUrl || this.BASE_URL,
      timeout: options?.timeout || 5000,
    });

    this.client.interceptors.request.use((config) => {
      if (!config.headers) {
        config.headers = new AxiosHeaders();
      }
      config.headers.Authorization = this.getBearerToken();
      return config;
    });
  }

  private getBearerToken(): string {
    return `Bearer ${this.accessToken}`;
  }

  private async login(): Promise<boolean> {
    try {
      const resp = await this.client.post<TokenDto>(
        '/v1/tokens/generate',
        {
          apiKey: this.apiKey,
          secretKey: this.secretKey,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      if (resp.status === 200) {
        this.lastLogin = new Date();
        this.accessToken = resp.data?.accessToken || '';
        this.refreshToken = resp.data?.refreshToken || '';
        return true;
      } else {
        return false;
      }
    } catch (err) {
      return false;
    }
  }

  private async loginByRefreshToken(): Promise<boolean> {
    try {
      const reqBody: RefreshTokenDto = {
        accessToken: this.accessToken,
        refreshToken: this.refreshToken,
      };
      const resp = await this.client.post<TokenDto>(
        '/v1/tokens/refresh',
        reqBody,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      if (resp.status === 200) {
        this.lastLogin = new Date();
        this.accessToken = resp.data.accessToken;
        this.refreshToken = resp.data.refreshToken;
        return true;
      } else {
        return false;
      }
    } catch (err) {
      return false;
    }
  }

  private async loginIfNeed<T>(cb: () => Promise<T>): Promise<T> {
    // login for first time
    if (!this.accessToken) {
      const loggedIn = await this.login();
      if (!loggedIn) {
        throw new Error('can not login to jibit payment server');
      }
    } else {
      const minutesSinceLogin =
        (new Date().getTime() - this.lastLogin.getTime()) / 1000 / 60;
      const jwtValidityDurationMinutes =
        this.options?.jwtValidityDurationMinutes || 30;

      if (minutesSinceLogin > jwtValidityDurationMinutes) {
        const hoursSinceLogin = minutesSinceLogin / 60;
        const rtValidityDurationHours =
          this.options?.rtValidityDurationHours || 24;

        if (hoursSinceLogin < rtValidityDurationHours) {
          const loggedIn = await this.login();
          if (!loggedIn) {
            throw new Error('can not login to jibit payment server');
          }
        } else {
          const loggedIn = await this.loginByRefreshToken();
          if (!loggedIn) {
            throw new Error('can not login to jibit payment server');
          }
        }
      }
    }

    return await cb();
  }

  protected async post<T>(
    endPoint: string,
    data?: any,
    config?: AxiosRequestConfig<T> | undefined
  ): Promise<T> {
    return this.loginIfNeed(
      () =>
        new Promise((resolve, reject) => {
          this.client
            .post<T>(endPoint, data, config)
            .then((resp) => {
              resolve(resp.data);
            })
            .catch((err: Error) => {
              reject(err);
            });
        })
    );
  }

  protected async get<T>(
    endPoint: string,
    params?: any,
    config?: AxiosRequestConfig<any> | undefined
  ): Promise<T> {
    return this.loginIfNeed(
      () =>
        new Promise((resolve, reject) => {
          this.client
            .get<T>(endPoint, {
              ...config,
              params,
            })
            .then((resp) => {
              resolve(resp.data);
            })
            .catch((err: Error) => {
              reject(err);
            });
        })
    );
  }
}

