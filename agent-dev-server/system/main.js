const { ProjectSyncService } = require('./sync.service');
const { FSService } = require('./fs.service');
const { AWSTokenService } = require('./aws-token.service');

async function run() {

  const isProduction = process.env.ENV === 'production';
  if (!isProduction) {
    return;
  }
  
  const syncService = new ProjectSyncService(
    new FSService(),
    new AWSTokenService(process.env.MODEL_BASE_URL)
  );

  console.log('Syncing project...');
  await syncService.syncProject();
  console.log('Project synced');
}

run();