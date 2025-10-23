import { AgentConfigurationType } from './components';
import { Attachment } from './files';
import { MessageModel } from '../messaging/MessageModel';

export enum MessagingMode {
  Agent = 'agent', // Agent mode, stops only when model responded with text
  Website = 'website', // Website mode, allows updating the UI, stops when model responded with tool
  Components = 'components', // Update is not allowed, stops when model responded with component
}

export enum MessageRoles {
  user = 'user',
  agent = 'assistant',
}

export type MessageRoleT = MessageRoles.user | MessageRoles.agent;

export enum AgentMessageTypes {
  Text = 'TXT',
  Component = 'Component',
  Tool = 'Tool',
}

export type AgentMessageTypeT =
  | AgentMessageTypes.Text
  | AgentMessageTypes.Component
  | AgentMessageTypes.Tool;

export interface IncomingMessageBasicI {
  messageId: string;
  responseId?: string;
}

export interface AgentMessagePayloadBasicI extends IncomingMessageBasicI {
  type: AgentMessageTypeT;
  content: any;
}
export interface UserMessagePayloadBaseI {
  id: string;
}

export interface UserTextMessagePayloadI extends UserMessagePayloadBaseI {
  type: 'TXT';
  content: string;
}

export interface UserAudioMessagePayloadI extends UserMessagePayloadBaseI {
  type: 'audio';
  content: {
    data: string;
    text?: string;
  };
}

export type UserMessagePayloadT = UserTextMessagePayloadI | UserAudioMessagePayloadI;

export interface AgentTextMessagePayloadI extends AgentMessagePayloadBasicI {
  type: AgentMessageTypes.Text;
  content: string;
}

export interface AgentToolPayloadI extends AgentMessagePayloadBasicI {
  type: AgentMessageTypes.Tool;
  tool: {
    name: string;
  };
  content: any;
}

export interface AgentComponentMessagePayloadI extends AgentMessagePayloadBasicI {
  messageId: string;
  type: AgentMessageTypes.Component;
  content: {
    componentName: string;
    componentCode: string;
    componentId: string;
    props: Record<string, any>;
  };
}

export interface AgentStateUpdateToolPayloadI extends AgentMessagePayloadBasicI {
  type: AgentMessageTypes.Tool;
  tool: {
    name: 'StateUpdate';
  };
  content: {
    conversationHistory: any[];
  };
}

export type AgentMessagePayloadT =
  | AgentTextMessagePayloadI
  | AgentComponentMessagePayloadI
  | AgentToolPayloadI
  | AgentStateUpdateToolPayloadI;

interface MessageBasicI {
  id: string;
  role: MessageRoleT;
}

export interface MessageUserI extends MessageBasicI {
  role: MessageRoles.user;
  files?: Attachment[];
  payload: UserMessagePayloadT;
  uiText?: string;
}

export interface MessageAgentI extends MessageBasicI {
  role: MessageRoles.agent;
  payload: AgentMessagePayloadT;
}

export type MessageT = MessageUserI | MessageAgentI;

/* UI Models */
export type AgentMessageT = {
  type: AgentMessagePayloadT['type'];
  content: AgentMessagePayloadT['content'];
  id: string;
  role: MessageRoles.agent;

  componentName?: string;
  uiText?: string;
};

export type UserMessageT = {
  type: UserMessagePayloadT['type'];
  content: UserMessagePayloadT['content'];
  id: string;
  role: MessageRoles.user;
  files?: Attachment[];
  uiText?: string;
};

export type UIMessageT = AgentMessageT | UserMessageT;

export type MessageGroupT = {
  request: MessageModel | null;
  responses: MessageModel[];
};

export type SendMessagePayloadT = {
  configId: string;
  message: UserMessagePayloadT;
  type?: AgentConfigurationType;
  files?: Attachment[];
  uiText?: string;
  conversationHistory?: any[];
  metadata?: Record<string, any>;
  renderedMessages?: UIMessageT[];
};

export type SendMessagePropsBase = {
  files?: Attachment[];
  uiText?: string;
  metadata?: Record<string, any>;
  conversationHistory?: any[];
  configId?: string;
};

export type SendMessagePropsT = SendMessagePropsBase &
  ({ instruction: string; audio?: never } | { audio: string; instruction?: never });
