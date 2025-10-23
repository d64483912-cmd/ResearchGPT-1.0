import { randomUUID } from 'crypto';

import {
  MessagingMode,
  SendMessageParamsT,
} from '../../types';
import CancelableStream from '../../services/llm/cancellable-stream';
import {
  ChatContentT,
  MessageContent,
} from '../../services/llm/contents/chat-content';
import OpenAIAudioService from '../../services/llm/openai-audio';
import EventBus from '../../services/event-bus';
import { createRealtimePrompt } from './prompts';
import AgentState from '../agent/agent-state';
import { prepareRenderedMessages } from '../tools/impl/retrieve-preview-messages.tool';
import { ToolRegistryFactory } from './tool-registry.factory';
import { DEFAULT_MODEL_NAME } from './defaults';
import ActionAgent from '../agent/action-agent';
import ActionAgentPromptConfig from '../agent/agent-prompt-config';
import { ModelProvider } from '../agent/interfaces';

type SendMessageResultT = {
  id: string;
  stream: CancelableStream<ChatContentT>;
};

type MessagingServiceParamsT = {
  audioService: OpenAIAudioService;
  eventBus: EventBus;
  modelProvider: ModelProvider;
};

type ProcessMessageParamsT = Omit<SendMessageParamsT, 'message'> & {
  userQuery: MessageContent;
  responseId: string;
};

export interface IMessagingService {
  sendMessage(params: SendMessageParamsT): Promise<SendMessageResultT>;
  textToVoice(params: { text: string }): Promise<NodeJS.ReadableStream>;
  voiceToText(params: { data: string }): Promise<{ text: string }>;
}

export class MessagingService implements IMessagingService {
  private audioService: OpenAIAudioService;
  private modelProvider: ModelProvider;

  constructor({ audioService, modelProvider }: MessagingServiceParamsT) {
    this.audioService = audioService;
    this.modelProvider = modelProvider;
  }

  textToVoice = async ({ text }) => {
    return this.audioService.textToVoiceStream({ text });
  };

  async voiceToText({ data }: { data: string }) {
    const buffer = Buffer.from(data, 'base64');
    return this.audioService.voiceToText({ buffer });
  }

  async sendMessage(params: SendMessageParamsT): Promise<SendMessageResultT> {
    this.loadRuntimeEnvironmentVariables();

    const { message, instruction, messagingMode, renderedMessages, ...rest } =
      params;
    const responseId: string = randomUUID();

    const userQuery = MessageContent.fromChatContent(message as ChatContentT);
    const renderedMessagesContent = prepareRenderedMessages(renderedMessages);
    const populatedInstruction = createRealtimePrompt(
      instruction,
      messagingMode,
      renderedMessagesContent
    );

    return this.processMessage({
      ...rest,
      userQuery,
      instruction: populatedInstruction,
      messagingMode,
      renderedMessages,
      responseId,
    });
  }

  private async processMessage(params: ProcessMessageParamsT): Promise<{
    id: string;
    stream: CancelableStream<ChatContentT>;
  }> {
    const {
      conversationHistory,
      files,
      responseId,
      userQuery,
      messagingMode,
      components = [],
      renderedMessages,
      configId,
      instruction,
    } = params;

    const agentState = new AgentState({
      userQuery,
      conversationHistory,
      files,
      responseId,
      renderedMessages,
      agentId: configId,
    });

    // Specify model name here
    const modelName = DEFAULT_MODEL_NAME;
    const toolRegistry = ToolRegistryFactory.createToolRegistry(components, messagingMode, modelName);

    const model = await this.modelProvider.getModel(modelName);


    const reasoningSettings = modelName?.startsWith('gpt-5') ? {
      reasoning: { effort: 'minimal' },
      text: { verbosity: 'high' }
    } : {};

    const agent = new ActionAgent({
      model,
      toolRegistry,
      messagingMode,
      initialState: agentState,
      // Agent mode doesn't need to reset tool choice, it must be required since the agent can only use tools
      resetToolChoice: messagingMode !== MessagingMode.Agent,
      modelSettings: {
        // Tool choice must be required in agent mode since the agent can only use tools
        // In other modes, tool choice can be auto since the agent can use tools or not
        toolChoice: messagingMode === MessagingMode.Agent ? 'required' : 'auto',
        ...reasoningSettings,
      },
      promptConfig: new ActionAgentPromptConfig({
        initialTemplate: instruction,
      }),
    });

    const stream = await agent.run();

    return {
      id: responseId,
      stream,
    };
  }

  /* Important, DO NOT DELETE: we need to load runtime environment variables on each request */
  private loadRuntimeEnvironmentVariables() {
    require('dotenv').config({ path: '.env.runtime', override: true });
  }
}
