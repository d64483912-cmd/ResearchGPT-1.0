import { messageDispatcher } from './lib/services/messageDispatcher';

type LogLevel = 'log' | 'warn' | 'error' | 'info' | 'debug';

interface CapturedLog {
  level: LogLevel;
  message: string;
  timestamp: number;
  stack?: string | null;
}

declare global {
  interface Window {
    LogCollectorAPI?: {
      getCapturedLogs: () => CapturedLog[];
      clearCapturedLogs: () => void;
    };
  }
}

/**
 * This service is used to collect logs from the console
 * It's used to send logs via iframe source
 */
export class LogCollectorService {
  private boundHandleMessage = this.handleMessage.bind(this);
  private unsubscribe?: () => void;

  public initialize() {
    this.destroy();

    this.unsubscribe = messageDispatcher.subscribe(
      'agent-get-logs-request',
      this.boundHandleMessage,
    );
    console.log('LogCollectorService initialized and subscribed');
  }

  public destroy() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = undefined;
      console.log('LogCollectorService destroyed and unsubscribed');
    }
  }

  private async handleMessage(ev: MessageEvent) {
    if (ev.data?.type === 'agent-get-logs-request') {
      try {
        const logs = window.LogCollectorAPI?.getCapturedLogs() || [];

        (ev.source as WindowProxy)?.postMessage(
          {
            type: 'agent-logs-response',
            logs: JSON.stringify(logs),
          },
          ev.origin || '*',
        );
      } catch (err) {
        console.error('Error sending logs:', err);
        (ev.source as WindowProxy)?.postMessage(
          {
            type: 'agent-logs-error',
            message: (err as Error).message,
          },
          ev.origin || '*',
        );
      }
    }
  }
}
