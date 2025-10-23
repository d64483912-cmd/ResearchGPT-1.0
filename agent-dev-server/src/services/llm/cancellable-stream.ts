import EventEmitter from 'events';

export type CancelableStreamEvent = 'next' | 'end' | 'abort';

/**
 * A lazy, cancelable stream wrapper around an upstream {@link AsyncIterable}.
 * The laziness is guaranteed by two key points:
 * 1. The upstream {@link AsyncIterable} should be provided as a {@link Promise}
 *    and is resolved only when the stream consumer initiates consuming items from the stream.
 * 2. The {@link AsyncIterable} itself.
 *
 * To cancel the stream, the {@link CancelableStream#abort} method should be used.
 * However, this doesn't abort the upstream {@link AsyncIterable} out-of-the-box.
 * It is the responsibility of the upstream {@link AsyncIterable} to handle abortion.
 * It can use {@link AbortSignal} to abort itself depending on the particular implementation
 * of the {@link AsyncIterable}. For instance, {@link AsyncIterable} can listen to
 * the 'abort' event on {@link AbortSignal} or use the {@link AbortSignal#aborted} state flag.
 *
 * @template T The type of elements in the stream.
 *
 * @example
 * // Create a CancelableStream from an array
 * const stream = CancelableStream.fromArray([1, 2, 3, 4, 5]);
 *
 * // Consume the stream
 * (async () => {
 *   for await (const value of stream) {
 *     console.log(value);
 *     if (value === 3) {
 *       stream.abort(); // Abort the stream when value is 3
 *     }
 *   }
 * })();
 *
 * @example
 * // Create a CancelableStream with a custom data factory
 * const customStream = new CancelableStream(async (abortSignal) => {
 *   async function* generateData() {
 *     for (let i = 0; i < 10; i++) {
 *       if (abortSignal.aborted) {
 *         console.log('Data generation aborted');
 *         return;
 *       }
 *       yield i;
 *       await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate async data
 *     }
 *   }
 *   return generateData();
 * });
 *
 * // Consume the custom stream
 * (async () => {
 *   for await (const value of customStream) {
 *     console.log(value);
 *     if (value === 5) {
 *       customStream.abort(); // Abort the stream when value is 5
 *     }
 *   }
 * })();
 *
 * @example
 * // Create a CancelableStream where the upstream stream has its own AbortController
 * const upstreamStreamWithAbort = new CancelableStream(async (abortSignal) => {
 *   const responseUpstream = callExternalApi();
 *   abortSignal.addEventListener('abort', () => responseUpstream.controller.abort());
 *   return responseUpstream;
 * });
 *
 * // Consume the stream
 * (async () => {
 *   for await (const value of upstreamStreamWithAbort) {
 *     console.log(value);
 *     if (value === 5) {
 *       upstreamStreamWithAbort.abort(); // Abort the stream when value is 5
 *     }
 *   }
 * })();
 *
 * @example
 * // Listen for events
 * const stream = CancelableStream.fromArray([1, 2, 3, 4, 5]);
 * stream.on('next', (value) => console.log('Next value:', value));
 * stream.on('end', () => console.log('Stream ended'));
 * stream.on('abort', () => console.log('Stream aborted'));
 */
export default class CancelableStream<T> extends EventEmitter implements AsyncIterable<T> {
  private readonly dataFactory: (abortSignal: AbortSignal) => Promise<AsyncIterable<T>>;
  private readonly controller: AbortController;
  private iteratorPromise: Promise<AsyncIterator<T>> | null = null;
  private stream: AsyncIterable<T> | null = null;

  constructor(dataFactory: (abortSignal: AbortSignal) => Promise<AsyncIterable<T>>) {
    super();
    this.controller = new AbortController();
    this.controller.signal.onabort = () => {
      this.emit('abort');
    };
    this.dataFactory = dataFactory;
  }

  [Symbol.asyncIterator](): AsyncIterator<T> {
    if (this.isAborted()) {
      return {
        next: async () => ({ done: true, value: undefined }),
        return: async () => ({ done: true, value: undefined }),
        throw: async () => { throw new Error('Iterator does not support throw.'); },
      };
    }

    if (!this.iteratorPromise) {
      this.iteratorPromise = this.dataFactory(this.controller.signal)
        .then((iterable) => {
          this.stream = iterable;
          return iterable[Symbol.asyncIterator]()
        });
    }

    const getIterator = async () => {
      const iterator = await this.iteratorPromise!;
      return {
        next: async (arg?: any) => {
          if (this.isAborted()) {
            return { done: true, value: undefined };
          }
          const result = await iterator.next(arg);
          if (result.done) {
            this.emit('end');
          } else {
            this.emit('next', result.value);
          }
          return result;
        },
        return: async (arg?: any) => {
          if (typeof iterator.return === 'function') {
            return iterator.return(arg);
          }
          return { done: true, value: undefined };
        },
        throw: async (arg?: any) => {
          if (typeof iterator.throw === 'function') {
            return iterator.throw(arg);
          }
          throw new Error('Iterator does not support throw.');
        },
      };
    };

    return {
      next: (arg?: any) => getIterator().then((it) => it.next(arg)),
      return: (arg?: any) => getIterator().then((it) => it.return(arg)),
      throw: (arg?: any) => getIterator().then((it) => it.throw(arg)),
    };
  }

  public on(event: CancelableStreamEvent, listener: (...args: any[]) => void): this {
    return super.on(event, listener);
  }

  /**
   * Aborts the stream and emits the 'abort' event.
   * After the stream is aborted, it will not produce any more data.
   *
   * Keep in mind that, an upstream {@link AsyncIterable} is not aborted by itself.
   * For resource efficiency, it is advisable for the upstream {@link AsyncIterable} to handle
   * the abortion appropriately, typically by listening to the `AbortSignal` or checking its
   * `aborted` state and abort the upstream appropriately.
   *
   * @example
   * const upstreamStreamWithAbort = new CancelableStream(async (abortSignal) => {
   *   const responseUpstream = callExternalApi();
   *
   *   // abort the upstream stream with its own method (depends on implementation)
   *   abortSignal.addEventListener('abort', () => responseUpstream.controller.abort());
   *
   *   return responseUpstream;
   * });
   */
  public abort() {
    this.controller.abort();
  }

  public isAborted(): boolean {
    return this.controller.signal.aborted;
  }

  public getStream(): AsyncIterable<T> {
    return this.stream;
  }

  public static fromArray<T>(array: T[]): CancelableStream<T> {
    return new CancelableStream<T>(async (abortSignal) => this.generateStream(array, abortSignal));
  }

  private static async* generateStream<T>(array: T[], abortSignal: AbortSignal): AsyncIterable<T> {
    for (const item of array) {
      if (abortSignal.aborted) {
        return;
      }
      yield item;
    }
  }
}
