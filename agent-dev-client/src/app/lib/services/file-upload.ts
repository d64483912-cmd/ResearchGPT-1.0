import { AxiosProgressEvent } from 'axios';
import { NetworkService } from './network';

type ConstructorDeps = {
  networkService: NetworkService;
};

export type FileUploadResult = { url: string; description: string; fileName: string };

export class FileUploadService {
  private readonly networkService: NetworkService;

  constructor({ networkService }: ConstructorDeps) {
    this.networkService = networkService;
  }

  // rework to params object
  public uploadFile = async (
    file: File,
    configId?: string | null,
    onUploadProgress?: (progressEvent: AxiosProgressEvent) => void,
  ): Promise<FileUploadResult> => {
    const formData = new FormData();
    formData.append('configId', configId || '');
    formData.append('file', file);

    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    };

    const result = await this.networkService.postForm<FileUploadResult>({
      subUrl: '/file/upload',
      body: formData,
      config,
    });

    return result;
  };
}
