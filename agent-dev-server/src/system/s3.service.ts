import {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from '@aws-sdk/client-s3';

export type S3ServiceParamsT = {
  bucketName: string;
  region: string;
  credentials: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string;
  };
};

export class S3Service {
  private client: S3Client;
  private bucketName: string;

  constructor({ bucketName, credentials, region }: S3ServiceParamsT) {
    this.client = new S3Client({
      region,
      credentials,
    });
    this.bucketName = bucketName;
  }

  async getFile(filePath: string): Promise<string> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({
          Bucket: this.bucketName,
          Key: filePath,
        })
      );
      return await response.Body.transformToString();
    } catch (error) {
      console.error(`Failed to get file ${filePath}:`, error);
      return null;
    }
  }


  async getAllDirectoryFilesPaths(prefix: string): Promise<string[]> {
    let continuationToken: string | undefined = undefined;
    const files: string[] = [];
    do {
      const response = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucketName,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        })
      );

      const pageKeys =
        response.Contents?.map((item) => item.Key!).filter(Boolean) || [];
      files.push(...pageKeys);

      continuationToken = response.IsTruncated
        ? response.NextContinuationToken
        : undefined;
    } while (continuationToken);
    return files;
  }
}
