import { v4 as uuidv4 } from 'uuid';
import { observable, computed, action } from 'mobx';

import {
  UserMessagePayloadT,
  Attachment,
  MessageRoles,
  AgentMessagePayloadT,
  SendMessagePayloadT,
  SendMessagePropsT,
  AgentMessageTypes,
  MessageGroupT,
  AgentComponentMessagePayloadI,
  UserMessageT,
  AgentMessageT,
  UIMessageT,
  MessagingMode,
  AgentTextMessagePayloadI,
} from '@/lib/types';

import { MessagingService } from '@/lib/services/messaging';
import { MessageModel } from './MessageModel';

const VOICE_TOOL_NAME = 'AssistantVoice';
import { BProgress } from '@bprogress/core';

export class MessagesStore {
  @observable accessor messageModels: MessageModel[] = [];
  @observable accessor userRequestPending: boolean = false;
  @observable accessor lastVoiceText: string = '';
  @observable accessor speechEnabled: boolean = false;
  @observable accessor isRecordingAudio: boolean = false;
  @observable accessor mode: MessagingMode;
  @observable accessor conversationHistory: any[] = [];

  private readonly messagingService: MessagingService;
  private currentRequestId: string | null = null;

  constructor({
    messagingService,
    mode,
  }: {
    messagingService: MessagingService;
    mode: MessagingMode;
  }) {
    this.messagingService = messagingService;
    this.mode = mode;
  }

  getMode(): MessagingMode {
    return this.mode;
  }

  @computed
  get lastMessageModel(): MessageModel | undefined {
    return this.messageModels[this.messageModels.length - 1];
  }

  @computed
  get messages(): MessageModel[] {
    return this.messageModels;
  }

  @computed
  get groupedMessages(): MessageGroupT[] {
    const groups: MessageGroupT[] = [];

    for (let i = 0; i < this.messageModels.length; i++) {
      const message: MessageGroupT = {
        request: null,
        responses: [],
      } as MessageGroupT;

      if (this.messageModels[i].role === MessageRoles.user) {
        message.request = this.messageModels[i];

        while (this.messageModels[i + 1] && this.messageModels[i + 1].role === MessageRoles.agent) {
          message.responses.push(this.messageModels[i + 1].copy());
          i++;
        }
      }

      if (message.request || message.responses.length > 0) {
        groups.push(message);
      }
    }
    return groups;
  }

  @action.bound
  private setUserRequestPending(pending: boolean) {
    this.userRequestPending = pending;
    if (this.mode === MessagingMode.Website) {
      if (pending) {
        BProgress.start();
      } else {
        BProgress.done();
      }
    }
  }

  @action.bound
  addUserMessage(payload: {
    message: UserMessagePayloadT;
    uiText?: string;
    files?: Attachment[];
  }): string {
    const messageId = uuidv4();

    const userMessage: UserMessageT = {
      id: messageId,
      role: MessageRoles.user,
      // When in update mode, user messages are not visible, so we don't need to show the uiText
      uiText: this.mode === MessagingMode.Website ? '' : payload.uiText,
      files: payload.files || [],
      type: payload.message.type,
      content: payload.message.content,
    };

    const messageModel = new MessageModel(userMessage);
    this.messageModels.push(messageModel);
    this.setUserRequestPending(true);

    return messageId;
  }

  @action.bound
  updateMessage(payload: AgentMessagePayloadT & { configId: string }) {
    if (this.processSystemTools(payload) || payload.type === AgentMessageTypes.Tool) {
      return;
    }

    const { messageId } = payload;
    const messageOptions = this.getMessageOptionsFromPayload({
      ...payload,
      messageId,
    });

    const targetModel = this.messageModels.find((m) => m.id === messageId);
    if (!targetModel) {
      this.messageModels.push(new MessageModel(messageOptions));
      return;
    }
    targetModel.updateMessage(messageOptions);
  }

  getMessageOptionsFromPayload(payload: AgentMessagePayloadT): UIMessageT {
    if (payload.type === AgentMessageTypes.Component) {
      const componentPayload = payload as AgentComponentMessagePayloadI;
      const agentMessage: AgentMessageT = {
        role: MessageRoles.agent,
        componentName: componentPayload.content.componentName,
        content: componentPayload.content,
        type: componentPayload.type,
        id: payload.messageId as string,
      };
      return agentMessage;
    }

    const textPayload = payload as AgentTextMessagePayloadI;
    return {
      role: MessageRoles.agent,
      id: payload.messageId as string,
      type: textPayload.type,
      content: textPayload.content,
      uiText: this.mode === MessagingMode.Website ? '' : undefined,
    };
  }

  @action.bound
  updateConversationHistory(conversationHistory: any[]) {
    this.conversationHistory = conversationHistory;
  }

  @action.bound
  updateAgentMessageAudioDescription(payload: { text: string }) {
    const { text } = payload;
    const targetModel = this.lastMessageModel;
    if (!targetModel || targetModel.role !== MessageRoles.user) {
      return;
    }
    targetModel.content.text = text;
  }

  @action.bound
  processStreamData = (configId: string) => (streamData: AgentMessagePayloadT) => {
    this.updateMessage({
      ...streamData,
      configId,
    });
  };

  @action.bound
  toggleSpeech() {
    this.speechEnabled = !this.speechEnabled;
  }

  @action.bound
  toggleRecordingAudio(isRecording: boolean) {
    this.isRecordingAudio = isRecording;
  }

  @action.bound
  updateLastVoiceText(text: string) {
    this.lastVoiceText = text;
  }

  @action.bound
  clearMessages() {
    this.messageModels = [];
    this.lastVoiceText = '';
    this.userRequestPending = false;
    this.currentRequestId = null;
  }

  @action.bound
  addMessage(params: UIMessageT) {
    const messageModel = new MessageModel(params);
    this.messageModels.push(messageModel);
  }

  getPayload(props: SendMessagePropsT): UserMessagePayloadT {
    if (props.audio) {
      return {
        id: uuidv4(),
        type: 'audio',
        content: {
          data: props.audio,
        },
      };
    }
    return {
      id: uuidv4(),
      type: 'TXT',
      content: props.instruction || '',
    };
  }

  @action.bound
  stopStreaming() {
    this.messagingService.stopStreaming();
    this.currentRequestId = null;
    this.setUserRequestPending(false);
  }

  @action.bound
  async sendMessage(props: SendMessagePropsT) {
    // If there's an ongoing request, stop it first
    if (this.userRequestPending) {
      this.messagingService.stopStreaming();
    }

    // Generate a new request ID for this request
    const requestId = uuidv4();
    this.currentRequestId = requestId;
    this.setUserRequestPending(true);

    const messagePayload = this.getPayload(props);

    return this.makeRequest({
      ...props,
      message: messagePayload,
      renderedMessages: this.messageModels.map((m) => m.toJSON()),
      configId: props.configId || '',
      requestId,
    });
  }

  @action.bound
  async makeRequest(props: SendMessagePayloadT & { requestId: string }) {
    const {
      configId,
      type = 'preview',
      files,
      metadata,
      message,
      conversationHistory = this.conversationHistory,
      renderedMessages = [],
      requestId,
    } = props;

    try {
      this.addUserMessage({
        message,
        uiText: props.uiText,
        files: props.files,
      });

      await this.updateAudioIfNeeded(message);

      await this.messagingService.sendMessage({
        message,
        conversationHistory,
        configId,
        streamCallback: this.processStreamData(configId),
        type,
        files,
        metadata,
        renderedMessages,
        messagingMode: this.mode,
      });
    } catch (error: any) {
      // Only log error if it's not an abort
      if (error?.name !== 'AbortError') {
        console.error('Failed to send message:', error);
      }
    } finally {
      // Only set pending to false if this is still the current request
      if (this.currentRequestId === requestId) {
        this.setUserRequestPending(false);
        this.currentRequestId = null;
      }
    }
  }

  @action.bound
  async updateAudioIfNeeded(messagePayload: UserMessagePayloadT) {
    if (messagePayload.type === 'audio') {
      try {
        const text = await this.messagingService.transcribeAudio({
          base64Str: messagePayload.content.data as string,
        });
        this.updateAgentMessageAudioDescription({ text });
        messagePayload.content.text = text;
      } catch (error) {
        console.error('Audio transcription failed:', error);
      }
    }
  }

  /**
   * Process system tools that are not visible to the user
   * @param payload - AgentMessagePayloadT
   * This is important system functionality that updates conversation history and voice text
   * DO NOT delete this function
   */
  private processSystemTools(payload: AgentMessagePayloadT): boolean {
    if (payload.type === AgentMessageTypes.Tool && payload.tool.name === 'StateUpdate') {
      this.updateConversationHistory(payload.content.conversationHistory);
      return true;
    }

    if (payload.type === AgentMessageTypes.Tool && payload.tool.name === VOICE_TOOL_NAME) {
      this.updateLastVoiceText(payload.content.props.text);
      return true;
    }

    return false;
  }
}
