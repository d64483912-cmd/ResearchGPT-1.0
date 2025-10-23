import { randomUUID } from 'crypto';
import { Response } from 'express';

export interface ISSEWrapper {
  send(data: object): void;
  close(): void;
}

/**
 * SSEWrapper class to handle Server-Sent Events (SSE) communication.
 */
export default class SSEWrapper implements ISSEWrapper {
  
  private response: Response;

  /**
   * Constructor to initialize the SSEWrapper with an Express response object.
   * @param response - Express response object
   */
  constructor(response: Response) {
    this.response = response;
    this.start();
  }
  
  /**
   * Starts the SSE connection by setting the appropriate headers.
   */
  private start() {
    this.response.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
      'Access-Control-Allow-Origin': '*'
    });
  }

  /**
   * Sends data to the client through the SSE connection.
   * @param data - Data to be sent to the client
   */
  send(data: object) {
    try {
      this.response.write('event: message\n')
      this.response.write(`id: ${randomUUID().toString()}\n`);
      this.response.write("data: " + JSON.stringify(data) + "\n\n");
    } catch (error) {
      console.error("Failed to send data:", error);
    }
  }

  /**
   * Closes the SSE connection gracefully.
   */
  close() {
    this.response.end();
  }
}
