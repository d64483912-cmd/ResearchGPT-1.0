const {
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
} = require('@aws-sdk/client-s3');

class S3Service {
  constructor({ bucketName, credentials, region }) {
    this.client = new S3Client({
      region,
      credentials,
    });
    this.bucketName = bucketName;
  }

  async getFile(filePath) {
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

  async getAllDirectoryFilesPaths(prefix) {
    let continuationToken = undefined;
    const files = [];
    do {
      const response = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucketName,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        })
      );

      const pageKeys =
        response.Contents?.map((item) => item.Key).filter(Boolean) || [];
      files.push(...pageKeys);

      continuationToken = response.IsTruncated
        ? response.NextContinuationToken
        : undefined;
    } while (continuationToken);
    return files;
  }
}

module.exports = { S3Service }; 