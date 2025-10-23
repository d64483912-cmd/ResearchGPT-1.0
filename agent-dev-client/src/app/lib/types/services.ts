import {
  FileReadingService,
  FileUploadService,
  LoggerService,
  MessagingService,
} from '@/lib/services';

export interface UIServicesContainerI {
  fileReadingService: FileReadingService;
  fileUploadService: FileUploadService;
}

export interface ServicesContainerI {
  loggerService: LoggerService;
  messagingService: MessagingService;
  fileUploadService: FileUploadService;
  fileReadingService: FileReadingService;
}
