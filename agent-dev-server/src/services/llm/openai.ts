import { OpenAI } from 'openai';
import {
  ChatCompletion,
  ChatCompletionChunk,
  ChatCompletionContentPart,
  ResponseFormatJSONObject,
  ResponseFormatJSONSchema,
  ChatCompletionAssistantMessageParam,
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionCreateParamsStreaming,
  ChatCompletionMessageToolCall,
  ChatCompletionToolMessageParam,
  ChatCompletionUserMessageParam,
} from 'openai/resources';

import untruncateJson from 'untruncate-json';
import { parse } from 'best-effort-json-parser';
import { zodResponseFormat } from 'openai/helpers/zod';

import {
  ChatContentT,
  TextContent,
} from './contents/chat-content';

import CancelableStream from './cancellable-stream';
import {
  ChatMessageRoleT,
  FinishReason,
  ILlmServiceRequestParams,
  LlmService,
  MessageImageData,
  FileContentMask,
  ResponseSchema,
  OpenAIRequestParams,
  ToolCallsMapT,
  Attachment,
} from './interfaces';

import ChatContentStream from './content-stream';
import ToolModel, { FunctionParameters } from './function';
import FunctionCall from './function-call';

import FileContentEncoder from '../../files/file-content-encoder';

import EventBus from '../../services/event-bus';
import { z } from 'zod';

import { makeDeferred } from '../../util/promise';
import { generateRandomString } from '../../util/id';

type FunctionCallType = 'auto' | 'required' | 'none';

export type OpenAIParams = {
  apiKey: string;
  baseURL?: string;
  defaultHeaders?: Record<string, string | null | undefined>;
};

export type OpenAIServiceConnectionParams = OpenAIParams;

export type OpenAIServiceParams = {
  defaultModel: string;
  eventBus: EventBus;
  fileEncoder: FileContentEncoder;
  connectionParams: OpenAIServiceConnectionParams;
};

export type OpenAIMessageRequest = OpenAI.ChatCompletionMessageParam;
export type OpenAIMessageResponse = OpenAI.ChatCompletionChunk;
export type OpenAIServiceT = LlmService<
  OpenAIMessageRequest,
  OpenAIMessageResponse
>;

const chatMessageRoleToOpenAiRoleMap: {
  [key in ChatMessageRoleT]: 'user' | 'assistant';
} = {
  assistant: 'assistant',
  user: 'user',
};

const events = {
  LLM_REQUEST: 'llm_request',
};

class OpenAIService
  implements LlmService<OpenAIMessageRequest, OpenAIMessageResponse>
{
  private readonly defaultModel: string;
  private readonly fileEncoder: FileContentEncoder;
  private readonly eventBus: EventBus;
  private readonly connectionParams: OpenAIServiceConnectionParams;

  constructor(settings: OpenAIServiceParams) {
    this.defaultModel = settings.defaultModel;
    this.fileEncoder = settings.fileEncoder;
    this.connectionParams = settings.connectionParams;
    this.eventBus = settings.eventBus;
  }

  private async getClient(): Promise<OpenAI> {
    const { apiKey, baseURL, defaultHeaders } = this.connectionParams;
    return new OpenAI({
      baseURL,
      apiKey,
      defaultHeaders,
    });
  }

  squash(messages: OpenAIMessageRequest[]): OpenAIMessageRequest {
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

    if (messages[0].role === 'user') {
      const names = messages.reduce(
        (acc, msg) => acc.add((msg as ChatCompletionUserMessageParam).name),
        new Set<string>()
      );

      if (names.size > 1) {
        throw new Error(
          `Messages of different participants can't be squashed: ${Array.from(
            names
          ).join(', ')}`
        );
      }

      return {
        role: 'user',
        content: messages.flatMap(
          (msg) => msg.content as ChatCompletionContentPart[]
        ),
        name: messages[0].name,
      };
    }

    throw new Error(
      `Squashing messages with a role ${messages[0].role} is not supported`
    );
  }

  async createFileMessage(
    file: Attachment,
    ...fileContentMasks: FileContentMask[]
  ): Promise<OpenAIMessageRequest> {
    const maskedFile = fileContentMasks.reduce(
      (resultFile, mask) => mask(resultFile),
      file
    );

    const encodedFile = await this.fileEncoder.encode(maskedFile);

    let message: OpenAI.ChatCompletionMessageParam;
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

  createAudioMessage(
    base64Str: string,
    role?: ChatMessageRoleT
  ): OpenAI.Chat.Completions.ChatCompletionMessageParam {
    return {
      role: chatMessageRoleToOpenAiRoleMap[role] || 'user',
      content: [
        {
          type: 'input_audio',
          input_audio: {
            data: base64Str,
            format: 'wav',
          },
        },
      ],
    } as ChatCompletionUserMessageParam;
  }

  createMessageWithToolCalls(
    message: OpenAIMessageRequest,
    toolCalls: ChatCompletionMessageToolCall[]
  ) {
    const result = {
      ...message,
    } as unknown as ChatCompletionAssistantMessageParam;

    result.tool_calls = toolCalls;
    return message;
  }

  createTextMessage(text: string, role?: ChatMessageRoleT) {
    return {
      role: chatMessageRoleToOpenAiRoleMap[role] || 'user',
      content: [
        {
          type: 'text' as 'text',
          text,
        },
      ],
    } as ChatCompletionUserMessageParam;
  }

  createSystemMessage(text: string) {
    return {
      role: 'user' as 'user',
      // role: "system" as "system",
      content: text,
    };
  }

  createAssistantToolRequestMessage(
    toolCalls: Array<FunctionCall<any>>,
    text: string
  ) {
    return {
      role: 'assistant',
      tool_calls: toolCalls.map((fnModel) => ({
        id: fnModel.getId(),
        type: 'function',
        function: {
          name: fnModel.getName(),
          arguments: fnModel.getRawArguments(),
        },
      })),
      content: text,
    } as ChatCompletionAssistantMessageParam;
  }

  createToolResponseMessage(toolCall: FunctionCall<any>, text: string) {
    return {
      role: 'tool',
      tool_call_id: toolCall.getId(),
      content: text,
    } as ChatCompletionToolMessageParam;
  }

  createImageMessage(
    data: MessageImageData | MessageImageData[]
  ): OpenAI.ChatCompletionMessageParam {
    if (!data) {
      return null;
    }

    if (Array.isArray(data)) {
      return {
        role: 'user',
        content: data.reduce(
          (result, imageData: MessageImageData, idx) =>
            result.concat([
              {
                type: 'image_url',
                image_url: {
                  url: imageData.src,
                  detail: imageData.detail || 'low',
                },
              },
              {
                type: 'text',
                text: `screenshot of screen ${idx + 1}`,
              },
            ]),
          []
        ),
      };
    }

    return {
      role: 'user',
      content: [
        {
          type: 'image_url',
          image_url: {
            url: data.src,
            detail: data.detail || 'low',
          },
        },
      ],
    };
  }

  async embeddings(data: string[]): Promise<number[][]> {
    const client = await this.getClient();
    const response = await client.embeddings.create({
      model: 'text-embedding-3-large',
      input: data,
    });
    const embeddings: number[][] = [];
    for (let i = 0; i < response.data.length; i++) {
      embeddings.push(response.data[i].embedding as number[]);
    }
    return embeddings;
  }

  async request(
    config: OpenAIRequestParams<OpenAIMessageRequest>
  ): Promise<ChatContentT[]> {
    const {
      maxTokens = 2800,
      maxCompletionTokens,
      temperature = 0,
      messages = [],
      model = this.defaultModel,
      seed = null,
      toolChoice = 'auto',
      modalities = ['text'],
      reasoningEffort,
      parallelToolCalls = true,
      prediction,
      json,
    } = config;

    const formattedMessages = this.formatMessages(messages);

    let params: ChatCompletionCreateParamsNonStreaming = {
      model,
      messages: formattedMessages,
      temperature,
      // seed,
      // modalities: modalities as ChatCompletionModality[],
    };

    const isReasoningModel = params.model.startsWith('o');

    if (isReasoningModel) {
      delete params.modalities;
      delete params.temperature;

      if (maxCompletionTokens) {
        params.max_completion_tokens = maxCompletionTokens;
      }
      if (reasoningEffort) {
        params.reasoning_effort = reasoningEffort;
      }
    } else if (maxTokens) {
      params.max_tokens = maxTokens;
    }

    if (prediction) {
      params.prediction = prediction;

      if (!model.startsWith('gpt-4o')) {
        throw new Error(
          'Predicted Outputs are only supported with the GPT-4o and GPT-4o-mini series of models.'
        );
      }

      if (params.logprobs) {
        delete params.logprobs;
      }
    }

    const tools = (config.tools as ToolModel[]) || [];
    if (tools.length) {
      params.tools = tools.map((fnModel) => ({
        type: 'function',
        function: {
          strict: fnModel.isStrict,
          name: fnModel.getName(),
          description: fnModel.getDescription(),
          parameters: fnModel.getParameters(),
        },
      }));
      params.parallel_tool_calls = parallelToolCalls;
      params.tool_choice = toolChoice as FunctionCallType;
    }

    if (json?.enabled) {
      params.response_format = this.getResponseFormat(json);
    }

    try {
      const deferred = makeDeferred();

      const client = await this.getClient();
      const result: ChatCompletion = await client.chat.completions.create(
        params
      );
      console.log(JSON.stringify(result.usage, null, 2));

      const allContents = [];
      const contentStream = new ChatContentStream();

      contentStream.on('data', (chunk: ChatContentT) => {
        allContents.push(chunk);
      });

      contentStream.on('end', () => {
        deferred.resolve(null);
        this.eventBus.emit(events.LLM_REQUEST, {
          ...config,
          output: allContents,
        });
      });

      await this.transformStringToTypedContent(result, config, contentStream);
      contentStream.endStream();

      const output = result.choices[0]?.message?.content || '';

      this.eventBus.emit(events.LLM_REQUEST, {
        ...config,
        ...params,
        output,
      });

      await deferred.promise;
      return allContents;
    } catch (error) {
      this.processError(error);
      throw error;
    }
  }

  async stream(
    config: OpenAIRequestParams<OpenAIMessageRequest>
  ): Promise<CancelableStream<ChatContentT>> {
    const {
      maxTokens = 2800,
      temperature = this.defaultModel.startsWith('o') ? 1 : 0,
      messages = [],
      model = this.defaultModel,
      toolChoice = 'auto',
      parallelToolCalls = true,
      seed = null,
      json,
    } = config;

    const tools = (config.tools as ToolModel[]) || [];
    const formattedMessages = this.formatMessages(messages);
    const params: ChatCompletionCreateParamsStreaming = {
      model,
      messages: formattedMessages,
      temperature,
      stream: true,
      logprobs: null,
      seed,
      modalities: ['text'],
    };

    if (this.defaultModel === 'o1-mini') {
      Object.assign(params, { max_completion_tokens: maxTokens });
    } else {
      Object.assign(params, { max_tokens: maxTokens });
    }

    if (json?.enabled) {
      params.response_format = this.getResponseFormat(json);
    }

    if (tools.length) {
      params.tools = tools.map((fnModel) => ({
        type: 'function',
        function: {
          strict: fnModel.isStrict,
          name: fnModel.getName(),
          description: fnModel.getDescription(),
          parameters: fnModel.getParameters(),
        },
      }));
      params.parallel_tool_calls = parallelToolCalls;
      params.tool_choice = toolChoice as FunctionCallType;
    }

    const client = await this.getClient();
    const responseStream = new CancelableStream<ChatCompletionChunk>(
      async (abortSignal) => {
        const response = await client.chat.completions.create(params);
        abortSignal.addEventListener('abort', () =>
          response.controller.abort()
        );
        response.controller.signal.addEventListener('abort', () =>
          console.log('OpenAI response stream aborted')
        );
        return response;
      }
    );

    const allContents = [];
    const contentStream = new ChatContentStream();

    contentStream.on('data', (chunk: ChatContentT) => {
      allContents.push(chunk);
    });

    contentStream.on('end', () => {
      // console.log(allContents);
      this.eventBus.emit(events.LLM_REQUEST, {
        ...config,
        output: allContents.filter((content) => {
          return content?.tool?.getFinishReason();
        }),
      });
    });

    const typedContentStream = this.transformStreamToTypedContent(
      responseStream,
      config,
      contentStream
    );
    return typedContentStream;
  }

  private transformStreamToTypedContent(
    response: CancelableStream<ChatCompletionChunk>,
    config: ILlmServiceRequestParams<OpenAIMessageRequest>,
    contentStream: ChatContentStream
  ): CancelableStream<ChatContentT> {
    const chatContentResponseStream = new CancelableStream<ChatContentT>(
      async (abortSignal) => {
        abortSignal.addEventListener('abort', () => contentStream.destroy());
        this.processStream(response, config, contentStream);
        return contentStream;
      }
    );

    chatContentResponseStream.on('abort', () => {
      response.abort();
      console.log('Chat content response stream aborted');
    });

    return chatContentResponseStream;
  }

  private async transformStringToTypedContent(
    openaiData: OpenAI.ChatCompletion,
    config: OpenAIRequestParams<OpenAIMessageRequest>,
    contentStream: ChatContentStream
  ): Promise<void> {
    const completion = openaiData as ChatCompletion;
    const text = completion.choices[0].message.content || '';
    if (text) {
      contentStream.append(
        new TextContent({
          messageId: '',
          content: text,
        })
      );
    }

    const toolCalls = completion.choices[0].message.tool_calls || [];
    for (const toolCall of toolCalls) {
      const fn = toolCall.function;
      const model = config.tools.find((fnModel) => fnModel.name === fn.name);
      if (model) {
        const fnCallModel = new FunctionCall({
          id: toolCall.id,
          name: fn.name,
          rawArgs: fn.arguments,
          parsedArgs: model.getParsingFn()(fn.arguments),
          isStreaming: false,
          finishReason: FinishReason.other,
        });
        await model.call(fnCallModel as FunctionCall<any>, contentStream, null, null);
      }
    }
  }

  async processStream(
    responseStream: CancelableStream<ChatCompletionChunk>,
    config: ILlmServiceRequestParams<OpenAIMessageRequest>,
    contentStream: ChatContentStream
  ) {
    try {
      const toolCallsMap = {};
      for await (const part of responseStream) {
        if (!part.choices.length) {
          continue;
        }

        const choice = part.choices[0];
        const { delta } = choice;
        const text = delta?.content || '';
        if (text) {
          setImmediate(() => {
            contentStream.append(
              new TextContent({
                messageId: '',
                content: delta.content,
              })
            );
          });
        }

        if (delta?.tool_calls) {
          await Promise.all(
            delta.tool_calls.map((toolCall) => {
              this.handleToolCall(
                toolCall,
                toolCallsMap,
                config,
                contentStream
              );
            })
          );
        }

        if (choice.finish_reason) {
          this.handleFinishReason(
            toolCallsMap,
            config,
            choice.finish_reason,
            contentStream
          );
        }
      }
      console.log(JSON.stringify(toolCallsMap, null, 2));
      contentStream.endStream();
    } catch (error) {
      this.processError(error);
      contentStream.destroy(new Error('Failed to process the OpenAI stream'));
    }
  }

  private async handleFinishReason(
    toolCallsMap: Record<
      number,
      { id: string; name: string; arguments: string }
    >,
    config: ILlmServiceRequestParams<OpenAIMessageRequest>,
    finishReason: string,
    contentStream: ChatContentStream
  ) {
    const reason =
      finishReason === 'length' ? FinishReason.length : FinishReason.other;

    const processingPromises = [];

    for (const idx in toolCallsMap) {
      if (toolCallsMap.hasOwnProperty(idx)) {
        const accumulatedToolCall = toolCallsMap[idx];
        if (accumulatedToolCall) {
          const promise = this.processToolCall(
            toolCallsMap,
            accumulatedToolCall,
            idx,
            config,
            reason,
            contentStream
          ).catch((e) => {
            console.error(e);
          });
          processingPromises.push(promise);
        }
      }
    }
    
    console.log(JSON.stringify(toolCallsMap, null, 2));

    await Promise.all(processingPromises);
  }

  private async handleToolCall(
    toolCall: ChatCompletionChunk.Choice.Delta.ToolCall,
    toolCallsMap: ToolCallsMapT,
    config: ILlmServiceRequestParams<OpenAIMessageRequest>,
    contentStream: ChatContentStream
  ) {
    const { index, id } = toolCall;

    if (!toolCallsMap[index]) {
      toolCallsMap[index] = {
        id: `call_${generateRandomString(4)}`,
        arguments: '',
        name: '',
      };
    }

    const accumulatedToolCall = toolCallsMap[index];

    const fn = toolCall.function;

    const prevArgsRaw = `${accumulatedToolCall.arguments}`;

    accumulatedToolCall.arguments += fn.arguments ?? '';
    accumulatedToolCall.name += fn.name ?? '';

    const model = config.tools.find(
      (fnModel) => fnModel.name === accumulatedToolCall.name
    );
    if (!model || !model.isStreaming) {
      return;
    }

    try {
      const argsStr = accumulatedToolCall.arguments;
      const { args } = this.getFunctionArguments(
        prevArgsRaw,
        argsStr
      );
      const fnCallModel = new FunctionCall<FunctionParameters>({
        id: accumulatedToolCall.id,
        name: accumulatedToolCall.name,
        rawArgs: argsStr,
        parsedArgs: args,
        isStreaming: true,
      });

      setImmediate(async () => {
        await model.call(fnCallModel, contentStream, null, null);
      });
    } catch (error) {
      console.debug(`${model.name} is not ready for streaming yet`);
    }
  }

  private async processToolCall(
    toolCallsMap: ToolCallsMapT,
    toolCall: { id: string; name: string; arguments: any },
    idx: string,
    config: ILlmServiceRequestParams<OpenAIMessageRequest>,
    reason: string,
    contentStream: ChatContentStream
  ) {
    const { name, arguments: args } = toolCall;

    const model = config.tools.find((fnModel) => fnModel.name === name);
    if (model) {
      try {
        const parsedArgs = model.getParsingFn()(args);
        const fnCallModel = new FunctionCall<FunctionParameters>({
          id: toolCall.id,
          name: toolCall.name,
          rawArgs: toolCall.arguments,
          parsedArgs,
          isStreaming: false,
          finishReason: reason,
        });

        await model.call(fnCallModel, contentStream, null, null);
      } catch (e) {
        console.error(e);
      }
    }
  }

  private getFunctionArguments(prevArgsRaw, newArgsRaw) {
    let prevArgs;
    try {
      prevArgs = prevArgsRaw ? parse(untruncateJson(prevArgsRaw)) : '';
    } catch (err) {
      // do nothing
    }
    const args = newArgsRaw ? parse(untruncateJson(newArgsRaw)) : null;
    return {
      prevArgs,
      args,
    };
  }

  private processError(error) {
    if (error.response?.status) {
      console.error(error.response.status, error.message);
      error.response.data.on('data', (data) => {
        const message = data.toString();
        try {
          const parsed = JSON.parse(message);
          console.error('An error occurred during OpenAI request: ', parsed);
        } catch (__) {
          console.error('An error occurred during OpenAI request: ', message);
        }
      });
    } else {
      console.error('An error occurred during OpenAI request', error);
    }
  }

  private formatMessages(messages) {
    return messages.filter((msg) => {
      return Boolean(msg.content) || msg.tool_calls;
    });
  }

  private getResponseFormat(json) {
    if (json.schema) {
      const { structure, name } = json.schema as ResponseSchema;
      if (structure instanceof z.Schema) {
        return zodResponseFormat(structure, name);
      } else {
        return {
          type: 'json_schema',
          json_schema: {
            name,
            strict: true,
            schema: structure as Record<string, unknown>,
          },
        } as ResponseFormatJSONSchema;
      }
    } else {
      return {
        type: 'json_object',
      } as ResponseFormatJSONObject;
    }
  }
}

export default OpenAIService;
