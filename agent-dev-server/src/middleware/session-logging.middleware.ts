import { Request, Response, NextFunction } from 'express';

export class SessionLoggingMiddleware {
  
  // Middleware function to extract session ID from cookies
  public middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const sessionId = req.cookies?.['esbuild-session'] || null;
      (req as any).esbuildSessionId = sessionId;
      next();
    };
  }

  public errorHandler() {
    return (error: Error, req: Request, res: Response, next: NextFunction) => {
      const sessionId = (req as any).esbuildSessionId;
      console.error(`[Session: ${sessionId}] Error: ${error.message}`, error.stack);
      next(error);
    };
  }
}