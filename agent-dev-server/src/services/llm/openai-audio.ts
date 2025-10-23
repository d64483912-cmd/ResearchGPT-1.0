import { OpenAI } from "openai";
import fs from "fs";
import { randomUUID } from "crypto";
import path from "path";

export type OpenAIParams = {
  apiKey: string;
  baseURL?: string;
  defaultHeaders?: Record<string, string | null | undefined>;
};

export type OpenAIServiceParams = {
  connectionParams: OpenAIParams;
  enableAudioPreview: boolean;
  enableProcessing: boolean;
};

class OpenAIAudioService {
  private readonly client: OpenAI;

  constructor(settings: OpenAIServiceParams) {
    this.client = new OpenAI({
      apiKey: settings.connectionParams.apiKey,
      baseURL: settings.connectionParams.baseURL,
      defaultHeaders: settings.connectionParams.defaultHeaders,
    });
  }

  async textToVoiceStream({ text }): Promise<NodeJS.ReadableStream> {
    return this.processTTSWithoutProcessing({ text });
  }

  private async processTTSWithoutProcessing({ text }) {
    try {
      const response = await this.client.audio.speech.create({
        model: "tts-1",
        voice: "alloy",
        input: text,
        response_format: "mp3",
      });
      return response.body as NodeJS.ReadableStream;
    } catch (error: any) {
      console.error("Error in TTS processing: " + error.message);
      throw error;
    }
  }

  async voiceToText({ buffer }: { buffer: Buffer }): Promise<{ text: string; }> {
    console.time('STT Whisper')
    const tempFile = path.join(__dirname, `${randomUUID()}.wav`);
    await fs.promises.writeFile(tempFile, buffer);
    const result = await this.client.audio.transcriptions.create({
      file: fs.createReadStream(tempFile),
      model: 'whisper-1',
      language: 'en',
    });
    fs.promises.unlink(tempFile);
    console.timeEnd('STT Whisper');
    return result;
  }
}

export default OpenAIAudioService;
