import { Model, ModelProvider,} from '@openai/agents-core';
import OpenAI from 'openai';

import { OpenAIResponsesModel } from './openai-responses.model';
import { OpenAIChatCompletionsModel } from './openai-completions.model';

/**
 * Options for OpenAIProvider.
 */
export type OpenAIProviderOptions = {
  apiKey?: string;
  baseURL?: string;
  organization?: string;
  project?: string;
  useResponses?: boolean;
  openAIClient?: OpenAI;
  defaultHeaders?: Record<string, string>;
};

/**
 * The provider of OpenAI's models (or Chat Completions compatible ones)
 */
export class OpenAIProvider implements ModelProvider {
  #client?: OpenAI;
  #options: OpenAIProviderOptions;
  #useResponses: boolean;

  constructor(options: OpenAIProviderOptions = {}) {
    this.#options = options;
    if (this.#options.openAIClient) {
      if (this.#options.apiKey) {
        throw new Error('Cannot provide both apiKey and openAIClient');
      }
      if (this.#options.baseURL) {  
        throw new Error('Cannot provide both baseURL and openAIClient');
      }
      this.#client = this.#options.openAIClient;
    }
    this.#useResponses = this.#options.useResponses ?? true;
  }

  /**
   * Lazy loads the OpenAI client to not throw an error if you don't have an API key set but
   * never actually use the client.
   */
  #getClient(): OpenAI {
    // If the constructor does not accept the OpenAI client,
    if (!this.#client) {
      this.#client = new OpenAI({
          apiKey: this.#options.apiKey,
          baseURL: this.#options.baseURL,
          organization: this.#options.organization,
          project: this.#options.project,
          defaultHeaders: this.#options.defaultHeaders || {},
        });
    }
    return this.#client;
  }
  
  async getModel(modelName?: string | undefined): Promise<Model> {
    const model = modelName || 'gpt-4.1';
    const useResponses = this.#useResponses;

    if (useResponses) {
      return new OpenAIResponsesModel(this.#getClient(), model);
    }

    return new OpenAIChatCompletionsModel(this.#getClient(), model);
  }
}