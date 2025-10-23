
import CancelableStream from './cancellable-stream';
import { Attachment, FileContentMask } from '../../files/interfaces';
import FunctionCall from './function-call';
import { ChatContentT } from './contents/chat-content';
import { OpenAIMessageRequest, OpenAIMessageResponse } from './openai';
import { ZodObject } from 'zod';
import { AnthropicMessageRequest, AnthropicMessageResponse } from './anthropic';
import { ChatCompletionPredictionContent } from 'openai/resources';
import ToolModel from './function';

export * from '../../files/interfaces';


export type FunctionCallParams<T> = {
  id: string;
  name: string;
  rawArgs: string;
  index?: number | null;
  parsedArgs: T;
  prevArgs?: T;
  isStreaming?: boolean;
  finishReason?: string | null;
};

/**
 * The IStreamContentParser interface defines the contract for parsing untyped content
 * from a stream and converting it into typed ChatContent instances.
 */
export interface IStreamContentParser {

  /**
   * Determines whether the parser can handle the given buffer based on its content or structure.
   * @param {string} buffer - The current buffer to check for compatibility with the parser.
   * @returns {boolean} - True if the parser can handle the buffer, false otherwise.
   */
  supports(buffer: string): boolean;

  /**
   * Returns the window size that the parser needs to determine if it can handle the buffer.
   * This often corresponds to the minimum amount of data required to make a parsing decision.
   * @returns {number} - The size of the window required by the parser to assess the buffer.
   */
  getWindowSize(): number;

  /**
   * Appends a new chunk of data to the parser's buffer and processes it to convert into
   * ChatContent instances. This method may also handle partial data and return the remainder
   * that could not be parsed due to incomplete information.
   * @param {string} chunk - The new chunk of data to append and process.
   * @returns {{ hasEnded: boolean; leftover: string }} - An object containing a flag indicating
   * whether the parsing has ended and any leftover string that was not parsed into ChatContent.
   */
  append(chunk: string): { hasEnded: boolean; leftover: string };

  /**
   * Handles the end of the stream, allowing the parser to finalize any processing, convert
   * any remaining data into ChatContent, and clean up resources.
   */
  end(): void;

  /**
   * Provides an asynchronous stream of parsed ChatContent instances, converting the raw
   * untyped content into structured data suitable for further processing or analysis.
   * @returns {AsyncIterable<IChatContent>} - An asynchronous iterable of ChatContent instances
   * resulting from the parsing of the stream.
   */
  stream(): AsyncIterable<ChatContentT>;
}

/**
 * The IChatContentToMessageConverter interface defines the contract for converting
 * typed chat content into a string suitable for use as an OpenAI prompt. Implementations
 * of this interface should provide a method to transform an array of ChatContent instances
 * into a formatted string that can be processed by OpenAI's models.
 */
export interface IChatContentToMessageConverter {

  /**
   * Converts an array of ChatContent instances into a single string message formatted
   * for an OpenAI prompt. This method should ensure that the resulting string is
   * structured in a way that is compatible with the expectations of OpenAI's models,
   * including any necessary formatting, ordering, or concatenation of content.
   *
   * @param {ChatContent[]} content - The array of ChatContent instances to convert.
   * @returns {string} - The resulting string message formatted for an OpenAI prompt.
   */
  convert(content: ChatContentT[]): string;
}

export interface ITokenCalculator<T> {
  calculateTextCost(text: string): number;
  calculateImageCost(base64Encoded: string, isHighResolution: boolean): number;
  calculateMessageCost(message: T): number;
  getTokensPerMessage(): number;
  getTokensPerRole(): number;
}

export interface ITokenCalculatorParams {
  tokensPerMessage?: number;
  tokensPerRole?: number;
}

export type MessageImageData = {
  src: string;
  detail?: 'low' | 'high';
  description?: string;
};

export type ResponseSchema = {
  structure: ZodObject<any> | object;
  name: string;
  strict?: boolean;
};

export type SpecificToolChoice = { type: 'function', function: { name: string } };
export type UniversalToolChoice = string | SpecificToolChoice;


export type ToolCallsMapT = Record<number, { id: string; name: string; index?: number; arguments: string }>;

export interface ILlmServiceRequestParams<T> {
  messages: T[];
  maxTokens?: number;
  maxCompletionTokens?: number;
  temperature?: number;
  model?: string;
  toolChoice?: UniversalToolChoice;
  parallelToolCalls?: boolean;
  tools?: ToolModel[];
  instruction?: T;
  reasoningEffort?: 'low' | 'medium' | 'high';
  json?: {
    enabled: boolean;
    schema?: ResponseSchema;
  };
  sessionId?: string;
  groupId?: string;
  thinking?: {
    type: 'enabled';
    budget_tokens: number;
  };
}

export interface OpenAIRequestParams<T> extends ILlmServiceRequestParams<T> {
  seed?: number | null;
  modalities?: string[] | null;
  prediction?: ChatCompletionPredictionContent | null;
}

export type ChatMessageRoleT = 'user' | 'assistant';

export interface LlmService<K, T> {
  embeddings(data: string[]): Promise<number[][]>;
  request(params: ILlmServiceRequestParams<K>): Promise<ChatContentT[]>;
  stream(params: ILlmServiceRequestParams<K>): Promise<CancelableStream<ChatContentT>>;
  createTextMessage(text: string, role?: ChatMessageRoleT): K;
  createSystemMessage(text: string): K;
  createImageMessage(imageData: MessageImageData | MessageImageData[], description?: string): K;
  createFileMessage(file: Attachment, ...fileContentMasks: FileContentMask[]): Promise<K>;
  createToolResponseMessage(tool: FunctionCall<any>, text: string): K;
  createAssistantToolRequestMessage(toolCalls: Array<FunctionCall<any>>, text: string): K;
  createAudioMessage(base64Str: string, role?: ChatMessageRoleT): K;
  /**
   * Combines multiple messages into a single message.
   *
   * @param messages The array of messages to be squashed into a single message.
   * @returns The resulting single message after squashing the input messages.
   */
  squash(messages: K[]): K
}

export enum FinishReason {
  length = 'length',
  other = 'other',
}

export type LlmMessageRequest = OpenAIMessageRequest | AnthropicMessageRequest;
export type LlmMessageResponse = OpenAIMessageResponse | AnthropicMessageResponse;

export type LlmServiceT = LlmService<LlmMessageRequest, LlmMessageResponse>;