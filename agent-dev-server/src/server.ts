import express, { Express } from 'express';
import http from 'node:http';
import cors from 'cors';
import { DependencyContainer } from './container';
import { createRouter } from './router';
import path from 'node:path';

export class Server {
  app: Express;
  httpServer: http.Server;

  private container: DependencyContainer;

  constructor() {
    this.app = express();
    this.httpServer = http.createServer(this.app);
    this.container = DependencyContainer.getInstance();
  }

  async start() {
    console.log('[Server] Starting Agent Dev Server...');

    await this.container.setup();

    this.app.use(express.json({ limit: '20mb' }));
    this.app.use(cors({
      origin: '*'
    }));
    
    this.app.use('/api', createRouter(this.container));
    
    this.app.get('/health', (req, res) => {
      res.status(200).json({ status: 'ok' });
    });

    // TODO needs to be checked on build time even if potentially modified by
    // user, access is not exposed to the client
    if (process.env.ENV === 'production') {
      const clientBuildPath = path.join(__dirname, '..', '..', 'agent-dev-client', 'build');
      console.log(`[Server] Serving client build from ${clientBuildPath}`);
      this.app.use(express.static(clientBuildPath));

      this.app.use("*", (req, res) => {
        res.sendFile(path.join(clientBuildPath, "index.html"));
      });
    } else {
      this.app.use("*", (req, res) => {
        res.status(401).json({ message: 'Unauthorized' });
      });
    }

    const PORT = this.container.settings.getSecret('DEV_SERVER_PORT') || 8090;
    this.httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`[Server] Express server listening on port ${PORT}`);
    });
  }
}
