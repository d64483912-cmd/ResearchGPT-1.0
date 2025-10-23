import { toPng } from 'html-to-image';
import { messageDispatcher } from './lib/services/messageDispatcher';

export class HTMLToImageService {
  private html2canvasModule: typeof import('html2canvas').default | null = null;

  private async getHtml2Canvas() {
    if (!this.html2canvasModule) {
      this.html2canvasModule = (await import('html2canvas')).default;
    }
    return this.html2canvasModule;
  }

  public async captureFullPage(height?: number): Promise<string> {
    try {
      const html2canvas = await this.getHtml2Canvas();
      const canvas = await html2canvas(document.documentElement, {
        windowHeight: height,
        useCORS: true,
        allowTaint: true,
      });
      return canvas.toDataURL('image/png');
    } catch (err) {
      const clone = document.documentElement.cloneNode(true) as HTMLElement;
      document.body.appendChild(clone);
      try {
        const png = await toPng(clone, {
          cacheBust: true,
          fetchRequestInit: {
            method: 'GET',
            cache: 'no-cache',
            mode: 'no-cors',
          },
        });
        clone.remove();
        return png;
      } catch (err) {
        console.error('Failed to capture full page:', err);
        clone.remove();
        throw err;
      }
    }
  }
}

export class ScreenshotListener {
  private htmlToImageService = new HTMLToImageService();
  private boundHandleMessage = this.handleMessage.bind(this);
  private unsubscribe?: () => void;

  public initialize() {
    this.destroy();
    this.unsubscribe = messageDispatcher.subscribe(
      'agent-capture-request',
      this.boundHandleMessage,
    );
    console.log('ScreenshotListener initialized and subscribed');
  }

  public destroy() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = undefined;
      console.log('ScreenshotListener destroyed and unsubscribed');
    }
  }

  private async handleMessage(ev: MessageEvent) {
    if (ev.data?.type === 'agent-capture-request') {
      try {
        const height = 2048;
        const result = await this.htmlToImageService.captureFullPage(height);
        (ev.source as WindowProxy)?.postMessage(
          {
            type: 'agent-screenshot',
            dataUrl: result,
          },
          ev.origin || '*',
        );
      } catch (err) {
        (ev.source as WindowProxy)?.postMessage(
          {
            type: 'agent-screenshot-error',
            message: (err as Error).message,
          },
          ev.origin || '*',
        );
      }
    }
  }
}
