import { Request, Response, Router } from "express";
import { IMessagingService } from "./messaging.service";
import SSEWrapper from "../../services/sse-wrapper";
import { Readable } from "stream";
import { MessagingMode } from "../../types";

interface IMessagingController {
  sendMessage(req: Request, res: Response): Promise<void>;
}

type MessagingControllerParamsT = {
  messagingService: IMessagingService;
};

export class MessagingController implements IMessagingController {
  private messagingService: IMessagingService;

  constructor(params: MessagingControllerParamsT) {
    this.messagingService = params.messagingService;
  }

  get router() {
    const router = Router();
    router.post('/message', this.sendMessage);
    router.post('/transcribe', this.voiceToText);
    router.get("/audio", this.textToVoice);

    return router;
  }

  sendMessage = async (req: Request, res: Response) => {
    const sseWrapper = new SSEWrapper(res);

    const {
      messages = [],
      files = [],
      instruction,
      message,
      configId,
      components = [],
      messagingMode = MessagingMode.Components,
      ...rest
    } = req.body;
    
    if (!configId) {
      throw new Error("configId must be presented");
    }
    try {
      const { id, stream } = await this.messagingService.sendMessage({
        configId,
        message,
        messages,
        instruction,
        files,
        components,
        messagingMode,
        ...rest,
      });

      for await (const content of stream) {
        if (res.closed) {
          console.log("Client closed connection during streaming, stopping send.");
          stream.abort();
          break;
        }
        content.responseId = id;
        sseWrapper.send(content);
      }
      
    } catch (error) {
      console.error(error);
    } finally {
      sseWrapper.close();
    }
  };

  textToVoice = async (req: Request, res: Response) => {
    const text = req.query.text as string;
    try {
      const stream = await this.messagingService.textToVoice({ text });

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Transfer-Encoding', 'chunked');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders();

      if (stream.on) {
        stream.on('error', (err) => {
          console.error('Stream Error: ' + err.message);
          if (!res.headersSent) {
            res.status(500).end('Server Error');
          } else {
            res.end();
          }
        });
      }
      
      if (stream.pipe) {
        stream.pipe(res);
      } else {
        Readable.fromWeb(stream as any).pipe(res);
      }
      
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: error });
    }
  };

  voiceToText = async (req: Request, res: Response) => {
    const base64Data = req.body.data as string;
    try {
      const result: any = await this.messagingService.voiceToText({
        data: base64Data,
      });
      res.status(200).json(result);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: error });
    }
  };
}
