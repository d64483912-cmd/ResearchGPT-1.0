const path = require('path');
const { S3Service } = require('./s3.service');

class ProjectSyncService {
  constructor(fsService, awsTokenService) {
    this.fsService = fsService;
    this.awsTokenService = awsTokenService;
  }

  async syncProject() {
    // --- Configuration ---
    // Read configuration from environment variables (matching start.sh)
    const agentsDirectory = process.env.AGENTS_DIRECTORY;
    const s3ServerBuildPrefix = process.env.S3_SERVER_BUILD_PREFIX;
    const s3ClientBuildPrefix = process.env.S3_CLIENT_BUILD_PREFIX;

    if (!agentsDirectory) {
      throw new Error('AGENTS_DIRECTORY environment variable is not set.');
    }
    if (!s3ServerBuildPrefix) {
      throw new Error(
        'S3_SERVER_BUILD_PREFIX environment variable is not set.'
      );
    }
    if (!s3ClientBuildPrefix) {
      throw new Error(
        'S3_CLIENT_BUILD_PREFIX environment variable is not set.'
      );
    }

    // --- S3 Source Paths ---
    // Use prefixes directly from environment variables (matching start.sh)
    const serverS3Path = `${s3ServerBuildPrefix}/`;
    const clientS3Path = `${s3ClientBuildPrefix}/`;

    // --- Local Target Paths ---
    // Match the paths from start.sh
    const localServerBuildTarget = '/app/packages/agent-dev-server/';
    const localClientBuildTarget = '/app/packages/agent-dev-client/';

    console.log(`[ProjectSyncService] Server source: ${serverS3Path}`);
    console.log(`[ProjectSyncService] Client source: ${clientS3Path}`);
    console.log(
      `[ProjectSyncService] Server target: ${localServerBuildTarget}`
    );
    console.log(
      `[ProjectSyncService] Client target: ${localClientBuildTarget}`
    );

    const temporaryCredentials = await this.getTemporaryCredentials();
    const s3Service = await this.createS3Service(temporaryCredentials);

    // --- Download Built Assets ---
    try {
      await this.downloadDirectory(
        s3Service,
        serverS3Path,
        localServerBuildTarget
      );
      console.log(
        `[ProjectSyncService] Server build download completed successfully.`
      );
    } catch (error) {
      console.warn(
        `[ProjectSyncService] Warning: Server build download failed, but continuing...`,
        error
      );
    }

    try {
      await this.downloadDirectory(
        s3Service,
        clientS3Path,
        localClientBuildTarget
      );
      console.log(
        `[ProjectSyncService] Client build download completed successfully.`
      );
    } catch (error) {
      console.warn(
        `[ProjectSyncService] Warning: Client build download failed, but continuing...`,
        error
      );
    }

    console.log(`[ProjectSyncService] Finished syncing`);
  }

  async getTemporaryCredentials() {
    const token = await this.awsTokenService.getToken();
    return token;
  }

  async downloadDirectory(s3Service, s3Path, localPath) {
    console.log(
      `[ProjectSyncService] Ensuring local target directory exists: ${localPath}`
    );

    // Ensure the directory exists (equivalent to mkdir -p)
    await this.fsService.mkdir(localPath, { recursive: true });

    const filesKeys = await s3Service.getAllDirectoryFilesPaths(s3Path);
    console.log(
      `[ProjectSyncService] Found ${filesKeys.length} files to download from ${s3Path}`
    );

    const chunkSize = 200;
    for (let i = 0; i < filesKeys.length; i += chunkSize) {
      const chunk = filesKeys.slice(i, i + chunkSize);
      await Promise.all(
        chunk.map(async (key) => {
          try {
            const content = await s3Service.getFile(key);
            const relativePath = key.replace(s3Path, '');
            const systemPath = path.join(localPath, relativePath);
            console.log('[ProjectSyncService] Writing file', systemPath);
            await this.fsService.write(systemPath, content);
          } catch (error) {
            console.error(
              `[ProjectSyncService] Error processing file ${key}:`,
              error
            );
          }
        })
      );
    }
  }

  async createS3Service(temporaryCredentials) {
    return new S3Service({
      bucketName: process.env.AGENTS_DIRECTORY,
      region: temporaryCredentials.region,
      credentials: {
        accessKeyId: temporaryCredentials.accessKeyId,
        secretAccessKey: temporaryCredentials.secretAccessKey,
        sessionToken: temporaryCredentials.sessionToken,
      },
    });
  }
}

module.exports = { ProjectSyncService };
