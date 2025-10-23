import { Attachment } from './files/interfaces';
import { AgentInputItem } from '@openai/agents';

export type AgentMessageTypeT = 'TXT' | 'Component' | 'Tool';
export interface IncomingMessageBasicI {
  messageId: string;
  contentId?: string;
  responseId?: string;
  previousVersion?: string;
}

export interface AgentMessagePayloadBasicI extends IncomingMessageBasicI {
  type: AgentMessageTypeT;
  content: any;
  index?: number | null;
}

export interface AgentTextMessagePayloadI extends AgentMessagePayloadBasicI {
  type: 'TXT';
  content: string;
}

export interface AgentToolPayloadI extends AgentMessagePayloadBasicI {
  type: 'Tool';
  tool: any;
  content: any;
}

export interface AgentComponentMessagePayloadI
  extends AgentMessagePayloadBasicI {
  type: 'Component';
  content: {
    componentName: string;
    componentCode: string;
    componentId: string;
    props: Record<string, any>;
  };
  tool?: any;
}

export type AgentMessagePayloadT =
  | AgentTextMessagePayloadI
  | AgentComponentMessagePayloadI
  | AgentToolPayloadI;

export type AgentMessageT = {
  componentName: string;
  type: AgentMessagePayloadT['type'];
  content: AgentMessagePayloadT['content'];
  id: string;
  role: MessageRoles.agent;
  uiText?: string;
};

export enum MessagingMode {
  Agent = 'agent', // Agent mode, stops only when model responded with text
  Website = 'website', // Website mode, allows updating the UI, stops when model responded with tool
  Components = 'components', // Update is not allowed, stops when model responded with component
}

export enum MessageRoles {
  user = 'user',
  agent = 'assistant',
}

export enum AgentMessageTypes {
  Text = 'TXT',
  Component = 'Component',
  Tool = 'Tool',
}

export interface UserTextMessagePayloadI {
  type: 'TXT';
  content: string;
}

export interface UserAudioMessagePayloadI {
  type: 'audio';
  content: {
    data: string;
    text?: string;
  };
}

export type UserMessagePayloadT =
  | UserTextMessagePayloadI
  | UserAudioMessagePayloadI;


export type UserMessageT = {
  type: UserMessagePayloadT['type'];
  content: UserMessagePayloadT['content'];
  id: string;
  role: MessageRoles.user;
  files?: Attachment[];
  uiText?: string;
};

export type ComponentConfigurationT = {
  type: 'component';
  componentName: string;
  name: string;
  parameters: Record<string, unknown>;
  description: string;
  isStrictSchema: boolean;
  isStreaming: boolean;
  requiresAgenticFeedback?: boolean;
};

export type McpConfigurationT = {
  type: 'mcp';
  serverLabel: string;
  serverUrl: string;
  headers?: Record<string, string>;
};

export type ToolConfigurationT = ComponentConfigurationT | McpConfigurationT;

export type SendMessageParamsT = {
  configId: string;
  message:
    | { type: 'TXT'; content: string }
    | { type: 'audio'; content: { data: string; text?: string } };
  instruction: string;
  conversationHistory: AgentInputItem[];
  files?: Attachment[];
  components?: ToolConfigurationT[];
  renderedMessages?: PreviewMessageT[];
  messagingMode?: MessagingMode;
};

export type UIMessageT = AgentMessageT | UserMessageT;

export type PreviewMessageT = UIMessageT;
