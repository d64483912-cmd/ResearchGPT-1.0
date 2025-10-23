import {
  AgentConfigurationType,
  Attachment,
  UserMessagePayloadT,
  MessagingMode,
} from '@/lib/types';

import { NetworkService } from './network';
import { SSEClient } from './sse-client';
import { UIMessageT } from '../types';
import instruction from '../../../instruction.md';
import { getRegisteredConfigs } from '@/lib/components/registry';

type ConstructorDeps = {
  networkService: NetworkService;
  isAuthorized: boolean;
};

type SendMessageParams = {
  message: UserMessagePayloadT;
  conversationHistory: any[];
  configId: string;
  streamCallback: (data: any) => void;
  type?: AgentConfigurationType;
  files?: Attachment[];
  metadata?: Record<string, any>;
  renderedMessages?: UIMessageT[];
  messagingMode?: MessagingMode;
};

export class MessagingService {
  private readonly networkService: NetworkService;
  private isAuthorized: boolean;
  private currentClient: SSEClient | null = null;

  constructor({ networkService, isAuthorized }: ConstructorDeps) {
    this.networkService = networkService;
    this.isAuthorized = isAuthorized;
  }

  public stopStreaming() {
    if (this.currentClient) {
      this.currentClient.abort();
      this.currentClient = null;
    }
  }

  public transcribeAudio = async ({ base64Str }: { base64Str: string }) => {
    const params = {
      subUrl: '/transcribe',
      body: {
        data: base64Str,
      },
    };

    if (this.isAuthorized) {
      const { text } = await this.networkService.postAuthorized<{
        text: string;
      }>(params);
      return text;
    }

    const { text } = await this.networkService.post<{ text: string }>(params);
    return text;
  };

  public sendMessage = async ({
    type,
    message,
    conversationHistory,
    configId,
    renderedMessages,
    streamCallback,
    metadata,
    files = [],
    messagingMode = MessagingMode.Components,
  }: SendMessageParams) => {
    const { raw } = instruction as any as { raw: string };
    const componentConfigs = getRegisteredConfigs();

    // Stop any existing stream before starting a new one
    this.stopStreaming();

    const client = new SSEClient(
      '/message',
      {
        message,
        instruction: raw,
        configId,
        conversationHistory,
        type,
        components: componentConfigs,
        files,
        metadata,
        renderedMessages,
        messagingMode,
      },
      this.isAuthorized,
      streamCallback,
      this.networkService,
    );

    this.currentClient = client;

    try {
      const result = await client.sendMessage();
      return result;
    } finally {
      this.currentClient = null;
    }
  };
}
