import {
  sessionTokenInterceptor,
  FileReadingService,
  FileUploadService,
  LoggerService,
  NetworkService,
  MessagingService,
} from './lib/services';

import { MessagesStore } from './lib/messaging/MessagesStore';
import { MessagingMode } from './lib/types';
import { ScreenshotListener } from './screenshotListener';

export interface Container {
  loggerService: LoggerService;
  networkService: NetworkService;
  messagingService: MessagingService;
  messagesStore: MessagesStore;
  screenshotListener: ScreenshotListener;
  fileReadingService: FileReadingService;
  fileUploadService: FileUploadService;
}

const getApiPort = () => {
  if (location.hostname === 'localhost' || location.hostname.includes('preview')) {
    return 8090;
  }
  return 443;
};

const getBaseUrl = () => {
  return location.protocol + '//' + location.hostname + ':' + getApiPort() + '/api';
};

export const buildContainer = async (): Promise<Container> => {
  const loggerService = new LoggerService({
    applicationName: 'agent-dev-client',
  });

  const networkService = new NetworkService({
    baseUrl: getBaseUrl(),
    loggerService,
    requestInterceptor: sessionTokenInterceptor,
  });

  const messagingService = new MessagingService({
    networkService,
    isAuthorized: false,
  });

  const messagesStore = new MessagesStore({
    messagingService,
    mode: MessagingMode.Agent,
  });

  const screenshotListener = new ScreenshotListener();
  screenshotListener.initialize();

  const fileReadingService = new FileReadingService();
  const fileUploadService = new FileUploadService({ networkService });

  return {
    loggerService,
    networkService,
    messagingService,
    messagesStore,
    screenshotListener,
    fileReadingService,
    fileUploadService,
  };
};
