import axios, { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { LoggerService } from './logger';
import { PlainObject } from '@/lib/types';

type DefaultMethodParamsT = {
  subUrl: string;
  httpClient?: AxiosInstance;
  /*
    Headers can be added here if needed
  */
};

export type ParamsWithBody = DefaultMethodParamsT & {
  body: any;
};

export type ParamsWithHeaders = {
  headers?: PlainObject;
};

export type ParamsWithConfig = {
  config?: AxiosRequestConfig;
};

type RequestInterceptorT = (
  config: InternalAxiosRequestConfig,
) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>;

export class NetworkService {
  private readonly loggerService: LoggerService;
  private readonly HTTPClient: AxiosInstance;
  private readonly tokenGetter: () => { accessToken: string; idToken: string };
  private readonly unauthorizedTrigger: () => void;

  private baseUrl: string;
  private requestInterceptor: RequestInterceptorT | undefined;

  constructor({
    loggerService,
    baseUrl,
    requestInterceptor,
    tokenGetter = () => ({ accessToken: '', idToken: '' }),
    unauthorizedTrigger = () => {},
  }: {
    loggerService: LoggerService;
    baseUrl: string;
    tokenGetter?: () => { accessToken: string; idToken: string };
    unauthorizedTrigger?: () => void;
    requestInterceptor?: RequestInterceptorT;
  }) {
    this.loggerService = loggerService;
    this.tokenGetter = tokenGetter;
    this.unauthorizedTrigger = unauthorizedTrigger;
    this.baseUrl = baseUrl;
    this.requestInterceptor = requestInterceptor;

    this.HTTPClient = axios.create({
      adapter: 'fetch',
      headers: {
        'Content-Type': 'application/json',
      },
      baseURL: baseUrl,
    });

    this.setupHTTPClient(this.HTTPClient);
  }

  get = async <T>({ subUrl, config = {} }: DefaultMethodParamsT & ParamsWithConfig): Promise<T> => {
    const response = await this.HTTPClient.get<T>(subUrl, config);
    return response?.data;
  };

  post = async <T>({
    subUrl,
    body,
    config = {},
    httpClient = this.HTTPClient,
  }: ParamsWithBody & ParamsWithConfig): Promise<T> => {
    const response = await httpClient.post<T>(subUrl, body, config);
    return response?.data;
  };

  put = async <T>({ subUrl, body, config = {} }: ParamsWithBody & ParamsWithConfig): Promise<T> => {
    const response = await this.HTTPClient.put<T>(subUrl, body, config);
    return response.data;
  };

  patch = async <T>({
    subUrl,
    body,
    config = {},
  }: ParamsWithBody & ParamsWithConfig): Promise<T> => {
    const response = await this.HTTPClient.patch<T>(subUrl, body, config);
    return response.data;
  };

  delete = async <T>({
    subUrl,
    config = {},
  }: DefaultMethodParamsT & ParamsWithConfig): Promise<T> => {
    const response = await this.HTTPClient.delete<T>(subUrl, config);
    return response.data;
  };

  postForm = async <T>({
    subUrl,
    body,
    config = {},
  }: ParamsWithBody & ParamsWithConfig): Promise<T> => {
    const uploadInstance = axios.create({
      headers: {
        'Content-Type': 'application/json',
      },
      baseURL: this.baseUrl,
    });
    this.setupHTTPClient(uploadInstance);

    const headers = this.provideAuth();
    config.headers = { ...(config.headers || {}), ...headers };

    const response = await uploadInstance.post<T>(subUrl, body, config);
    return response.data;
  };

  private provideAuth = (headers: PlainObject = {}) => {
    const { accessToken, idToken } = this.tokenGetter();

    return {
      ...headers,
      Authorization: `Bearer ${accessToken || ''}`,
      ['X-ID-Token']: idToken || '',
    };
  };

  getAuthorized = async <T>({
    subUrl,
    config = {},
  }: DefaultMethodParamsT & ParamsWithConfig): Promise<T> => {
    const headers = this.provideAuth();
    config.headers = { ...config.headers, ...headers };
    return this.get<T>({ subUrl, config });
  };

  postAuthorized = async <T>({
    subUrl,
    body,
    config = {},
  }: ParamsWithBody & ParamsWithConfig): Promise<T> => {
    const headers = this.provideAuth();
    config.headers = { ...config.headers, ...headers };
    return this.post<T>({ subUrl, body, config });
  };

  putAuthorized = async <T>({
    subUrl,
    body,
    config = {},
  }: ParamsWithBody & ParamsWithConfig): Promise<T> => {
    const headers = this.provideAuth();
    config.headers = { ...config.headers, ...headers };
    return this.put<T>({ subUrl, body, config });
  };

  patchAuthorized = async <T>({
    subUrl,
    body,
    config = {},
  }: ParamsWithBody & ParamsWithConfig): Promise<T> => {
    const headers = this.provideAuth();
    config.headers = { ...config.headers, ...headers };
    return this.patch<T>({ subUrl, body, config });
  };

  deleteAuthorized = async <T>({
    subUrl,
    config = {},
  }: DefaultMethodParamsT & ParamsWithConfig): Promise<T> => {
    const headers = this.provideAuth();
    config.headers = { ...config.headers, ...headers };
    return this.delete<T>({ subUrl, config });
  };

  private setupHTTPClient(client: AxiosInstance) {
    if (this.requestInterceptor) {
      client.interceptors.request.use(this.requestInterceptor, (error) => Promise.reject(error));
    }

    client.interceptors.response.use(
      function (response) {
        return response;
      },
      (error) => {
        if (error.response && error.response.status === 401) {
          this.unauthorizedTrigger();
          return;
        }
        return Promise.reject(error);
      },
    );
  }

  getBaseUrl = () => {
    return this.baseUrl;
  };
}
