
import { Readable } from 'stream';
import { ChatContentT } from './contents/chat-content';

export default class ChatContentStream extends Readable {
  private contents: ChatContentT[] = [];
  private hasEnded: boolean = false;

  constructor(options?: ConstructorParameters<typeof Readable>[0]) {
    super({ ...options, objectMode: true });
  }

  _read(): void {
    let pushed = true;
    while (pushed && this.contents.length > 0 && !this.hasEnded) {
      const content = this.contents.shift();
      pushed = this.push(content); // push content to the stream's read queue
    }

    if (this.hasEnded && this.contents.length === 0) {
      this.push(null); // signaling that no more data will be pushed
    }
  }

  append(content: ChatContentT) {
    this.contents.push(content);
    this._read();
  }

  endStream() {
    this.hasEnded = true;
    this._read(); // Push remaining contents and then close the stream
  }

  _destroy(error: Error | null, callback: (error?: Error | null) => void): void {
    this.contents = [];
    this.push(null); // End the stream without pushing any more data
    callback(error);
  }
}
