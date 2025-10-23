import { PlainObject } from 'shared-types';
import { NetworkService, ParamsWithBody, ParamsWithConfig } from './network';
import EventSourceStream from '@server-sent-stream/web';

const isAbortError = (e: unknown): boolean => {
  return typeof e === 'object' && e !== null && (e as { name?: string }).name === 'AbortError';
};

// Cache environment check for performance
const HAS_RAF = typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function';

// Max queue size before forcing a flush (prevents memory buildup on fast streams)
const MAX_QUEUE_SIZE = 50;

export class SSEClient<T = unknown> {
  private readonly url: string;
  private readonly body: PlainObject;
  private readonly callback: (data: T) => void;
  private readonly networkService: NetworkService;
  private readonly isAuthorized: boolean = false;
  private controller: AbortController | null = null;
  private rafId: number | null = null;
  private queue: T[] = [];

  constructor(
    url: string,
    body: PlainObject,
    isAuthorized: boolean,
    callback: (data: T) => void,
    networkService: NetworkService,
  ) {
    this.url = url;
    this.body = body;
    this.callback = callback;
    this.networkService = networkService;
    this.isAuthorized = isAuthorized;
  }

  public async sendMessage() {
    this.controller = new AbortController();
    const params = {
      subUrl: this.url,
      body: this.body,
      config: {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        responseType: 'stream',
        signal: this.controller.signal,
      },
    } as ParamsWithConfig & ParamsWithBody;

    try {
      if (this.isAuthorized) {
        const response = await this.networkService.postAuthorized<ReadableStream>(params);
        await this.handleResponse(response as ReadableStream<Uint8Array>);
      } else {
        const response = await this.networkService.post<ReadableStream>(params);
        await this.handleResponse(response as ReadableStream<Uint8Array>);
      }
    } catch (error: unknown) {
      if (!isAbortError(error)) {
        console.error('SSEClient sendMessage error:', error);
        this.abort();
      }
      console.log('SSEClient request aborted.');
    } finally {
      this.controller = null;
    }
  }

  public abort() {
    if (this.controller) {
      console.log('Aborting SSEClient request...');
      this.controller.abort();
    }
    this.flushQueueNow(false);
  }

  private async handleResponse(response: ReadableStream<Uint8Array>) {
    const transform = new EventSourceStream();
    const events = response.pipeThrough(transform);
    const reader = events.getReader();

    try {
      let checkCount = 0;
      while (true) {
        // Check abort signal less frequently (every 10 reads) for performance
        if (++checkCount % 10 === 0 && this.controller?.signal.aborted) {
          console.log('Stream reading stopped due to abort signal.');
          try {
            await reader.cancel('Aborted');
          } catch {}
          break;
        }

        const { done, value } = await reader.read();
        if (done) break;

        // Only parse JSON payloads; silently ignore non-JSON keep-alives
        const d = value.data;
        if (!d || d === '[DONE]' || d === 'ping') {
          continue;
        }
        
        // Optimize first character check - use charCodeAt for faster comparison
        const firstChar = d.charCodeAt(0);
        if (firstChar === 123 || firstChar === 91) { // '{' = 123, '[' = 91
          try {
            const data = JSON.parse(d) as T;
            this.enqueueForFlush(data);
          } catch {
            // ignore malformed JSON to avoid hot-path logging
          }
        } else {
          this.enqueueForFlush(d as unknown as T);
        }
      }
    } catch (err) {
      if (!isAbortError(err)) {
        console.error('Error while reading the stream:', err);
        throw err;
      }
    } finally {
      this.flushQueueNow(true);
      try {
        reader.releaseLock?.();
      } catch {}
    }
  }

  private enqueueForFlush(item: T) {
    this.queue.push(item);
    
    // Force flush if queue is getting too large to prevent memory buildup
    if (this.queue.length >= MAX_QUEUE_SIZE) {
      if (this.rafId != null && HAS_RAF) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.flushQueue();
      return;
    }
    
    if (this.rafId == null) {
      if (HAS_RAF) {
        this.rafId = window.requestAnimationFrame(() => this.flushQueue());
      } else {
        // test/non-browser: flush synchronously
        this.flushQueue();
      }
    }
  }

  /* 
  Runs as the scheduled tick. Drains the queue, and calls the callback for each item. 
  It assumes it was invoked by the scheduled tick.
  */
  private flushQueue() {
    this.rafId = null;
    if (this.queue.length === 0) return;

    const batch = this.queue;
    this.queue = [];
    for (const item of batch) {
      try {
        this.callback(item);
      } catch (e) {
        console.error('SSEClient callback error:', e);
      }
    }
  }

  /*
   Immediate finalizer. It first cancels any pending rAF so no stray flush happens later, then either:
   deliver=false (on abort): drops the queue without invoking the callback
   deliver=true (on normal end): drains the remaining queue right away
  */
  private flushQueueNow(deliver: boolean = true) {
    if (this.rafId != null && HAS_RAF) {
      try {
        window.cancelAnimationFrame(this.rafId);
      } catch {}
    }
    this.rafId = null;
    if (!deliver) {
      this.queue = [];
      return;
    }
    this.flushQueue();
  }
}
