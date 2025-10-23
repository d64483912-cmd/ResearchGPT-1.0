import { Router } from 'express';
import { DependencyContainer } from './container';

export const createRouter = (container: DependencyContainer) => {
  const router = Router();
  
  router.get('/health', (req, res) => {
    res.status(200).json({
      ok: true
    });
  });

  const messagingController = container.createMessagingController();
  router.use(messagingController.router);

  return router;
};
