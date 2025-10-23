/**
 * TODO add support for function models
 */

import Anthropic from '@anthropic-ai/sdk';
import {
  ContentBlock,
  ImageBlockParam,
  MessageStreamEvent,
} from '@anthropic-ai/sdk/resources';
import { TextBlock } from '@anthropic-ai/sdk/src/resources/messages';

import { ChatContentT, TextContent } from './contents/chat-content';

import CancelableStream from './cancellable-stream';
import {
  ChatMessageRoleT,
  ILlmServiceRequestParams,
  LlmService,
  MessageImageData,
  FileContentMask,
} from './interfaces';

import ChatContentStream from './content-stream';
import FunctionCall from './function-call';
import { Attachment } from 'shared-types';
import FileContentEncoder from '../../files/file-content-encoder';

export type AnthropicMessageRequest = Anthropic.MessageParam;
export type AnthropicMessageResponse = Anthropic.Message;
export type AnthropicServiceT = LlmService<
  AnthropicMessageRequest,
  AnthropicMessageResponse
>;

const chatMessageRoleToAnthropicMap: {
  [key in ChatMessageRoleT]: 'user' | 'assistant';
} = {
  assistant: 'assistant',
  user: 'user',
};

export default class AnthropicLlm
  implements LlmService<Anthropic.MessageParam, Anthropic.Message>
{
  private readonly client: Anthropic;
  private readonly fileEncoder: FileContentEncoder;

  public model: string = 'claude-3-5-sonnet-20241022';

  constructor(params: { fileEncoder: FileContentEncoder }) {
    this.fileEncoder = params.fileEncoder;
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  squash(messages: Anthropic.MessageParam[]): Anthropic.MessageParam {
    if (messages.length === 1) {
      return messages[0];
    }

    const roles = messages.reduce(
      (acc, msg) => acc.add(msg.role),
      new Set<string>()
    );

    if (roles.size > 1) {
      throw new Error(
        `Messages of different roles can't be squashed: ${Array.from(
          roles
        ).join(', ')}`
      );
    }

    return {
      role: messages[0].role,
      content: messages.flatMap(
        (msg) => msg.content as Array<TextBlock | ImageBlockParam>
      ),
    };
  }

  createAudioMessage(
    base64Str: string,
    role?: ChatMessageRoleT
  ): Anthropic.Messages.MessageParam {
    throw Error('not supported');
  }

  async createFileMessage(
    file: Attachment,
    ...fileContentMasks: FileContentMask[]
  ): Promise<AnthropicMessageRequest> {
    const maskedFile = fileContentMasks.reduce(
      (resultFile, mask) => mask(resultFile),
      file
    );

    const encodedFile = await this.fileEncoder.encode(maskedFile);

    const encoded = encodedFile.llmEncoded;
    return this.squash(
      encoded
        .map(({ contentType, data }) => {
          if (['text', 'json'].includes(contentType)) {
            return this.createTextMessage(`File name:${file.name}\n\n${data}`);
          }
          if (contentType === 'base64_image') {
            return this.createImageMessage({
              src: data,
            });
          }
          return null;
        })
        .filter(Boolean)
    );
  }

  createTextMessage(
    text: string,
    role?: ChatMessageRoleT
  ): AnthropicMessageRequest {
    const content: Anthropic.TextBlock[] = [
      {
        type: 'text',
        text,
      },
    ];
    return {
      role: chatMessageRoleToAnthropicMap[role] || 'user',
      content,
    };
  }

  createSystemMessage(text: string) {
    return this.createTextMessage(text);
  }

  createImageMessage(
    data: MessageImageData | MessageImageData[]
  ): Anthropic.MessageParam {
    if (!data) {
      return null;
    }

    const formatSrc = (src: string) => {
      if (src.includes('base64,')) {
        const tmp = src.split('base64,');
        return tmp[tmp.length - 1].trim();
      }
      return src;
    };

    if (Array.isArray(data)) {
      return {
        role: 'user',
        content: data.reduce((result, imageData: MessageImageData) => {
          const messages: Array<
            Anthropic.TextBlock | Anthropic.ImageBlockParam
          > = [
            {
              type: 'image',
              source: {
                data: formatSrc(imageData.src),
                type: 'base64',
                media_type: 'image/jpeg',
              },
            } as ImageBlockParam,
          ];

          if (imageData.description) {
            messages.push({
              type: 'text',
              text: imageData.description,
            });
          }

          return result.concat(messages);
        }, []),
      };
    }

    return {
      role: 'user',
      content: [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: 'image/jpeg',
            data: formatSrc(data.src),
          },
        },
      ],
    };
  }

  createToolResponseMessage(
    tool: FunctionCall<any>,
    text: string
  ): Anthropic.Message {
    throw Error('not implemented');
  }
  createAssistantToolRequestMessage(
    toolCalls: Array<FunctionCall<any>>,
    text: string
  ): Anthropic.Message {
    throw Error('not implemented');
  }

  async embeddings(): Promise<number[][]> {
    throw Error('not implemented');
  }

  async request(config): Promise<ChatContentT[]> {
    const { maxTokens = 2800, temperature = 0, messages = [] } = config;

    try {
      const formattedMessages = this.formatMessages(messages);
      const result = await this.client.messages.create({
        max_tokens: maxTokens,
        temperature,
        messages: formattedMessages,
        model: this.model,
      });

      console.log('Real usage: ', result.usage);
      const typedContent = this.transformArrayToTypedContent(result.content);
      return typedContent;
    } catch (error) {
      this.processError(error);
      throw error;
    }
  }

  async stream(
    params: ILlmServiceRequestParams<Anthropic.MessageParam>
  ): Promise<CancelableStream<ChatContentT>> {
    const { maxTokens = 2800, temperature = 0, messages = [] } = params;

    const responseStream = new CancelableStream<MessageStreamEvent>(
      async (abortSignal) => {
        const formattedMessages = this.formatMessages(messages);
        const response = await this.client.messages.create({
          max_tokens: maxTokens,
          temperature,
          messages: formattedMessages,
          model: this.model,
          stream: true,
        });
        abortSignal.addEventListener('abort', () =>
          response.controller.abort()
        );
        return response;
      }
    );
    responseStream.on('abort', () =>
      console.log('Anthropic response stream aborted')
    );

    try {
      return this.transformStreamToTypedContent(responseStream);
    } catch (error) {
      this.processError(error);
      throw error;
    }
  }

  private processError(error) {
    if (error.response?.status) {
      console.error(error.response.status, error.message);
      error.response.data.on('data', (data) => {
        const message = data.toString();
        try {
          const parsed = JSON.parse(message);
          console.error('An error occurred during Anthropic request: ', parsed);
        } catch (__) {
          console.error(
            'An error occurred during Anthropic request: ',
            message
          );
        }
      });
    } else {
      console.error('An error occurred during Anthropic request', error);
    }
  }

  private transformStreamToTypedContent(
    response: CancelableStream<MessageStreamEvent>
  ): CancelableStream<ChatContentT> {
    const chatContentResponseStream = new CancelableStream<ChatContentT>(
      async () => {
        const contentStream = new ChatContentStream();
        this.processStream(response, async (content: ChatContentT) => {
          if (content) {
            await contentStream.append(content);
          } else {
            contentStream.endStream();
          }
        });
        return contentStream;
      }
    );

    chatContentResponseStream.on('abort', () => {
      console.log('Chat content response stream aborted');
      response.abort();
    });
    return chatContentResponseStream;
  }

  private async transformArrayToTypedContent(
    openaiData: ContentBlock[]
  ): Promise<ChatContentT[]> {
    if (Array.isArray(openaiData)) {
      const contents = [];
      for (const contentBlock of openaiData) {
        if (contentBlock.type === 'text') {
          contents.push(
            new TextContent({
              messageId: '',
              responseId: '',
              content: contentBlock.text,
            })
          );
        }
      }
      return contents;
    }
    throw new Error('Invalid openaiData type for transformToTypedContent');
  }

  private async processStream(
    stream: CancelableStream<MessageStreamEvent>,
    callback: (data: ChatContentT) => Promise<void>
  ) {

    for await (const part of stream) {
      let text;
      let isDone = false;

      if (part.type === 'content_block_start') {
        if (part.content_block.type === 'text') {
          text = part.content_block.text;
        }
      } else if (part.type === 'content_block_delta') {
        if (part.delta.type === 'text_delta') {
          text = part.delta.text;
        }
      } else if (part.type === 'message_start') {
        text = part.message.content;
      } else if (part.type === 'message_delta') {
        text = '';
      } else if (part.type === 'message_stop') {
        isDone = true;
      }

      callback(
        new TextContent({
          messageId: '',
          responseId: '',
          content: text,
        })
      );
    }
    callback(null);
  }

  private formatMessages(messages) {
    const filtered = messages.filter((msg) => Boolean(msg.content));
    return this.groupMessages(filtered);
  }

  private groupMessages(messages: Anthropic.Message[]) {
    const result = [];
    const copiedMessages = JSON.parse(JSON.stringify(messages));
    let currentMessage = null;

    const checkAndCreateContent = (
      content: string | Anthropic.ContentBlock[]
    ) => {
      if (typeof content === 'string') {
        return this.createTextMessage(content).content;
      }
      return content || [];
    };

    copiedMessages.forEach((message, idx: number) => {
      if (idx === 0 || copiedMessages[idx - 1].role !== message.role) {
        currentMessage = message;
        result.push(message);
      } else {
        currentMessage.content = [
          ...checkAndCreateContent(currentMessage.content),
          ...checkAndCreateContent(message.content),
        ];
      }
    });
    return result;
  }
}
