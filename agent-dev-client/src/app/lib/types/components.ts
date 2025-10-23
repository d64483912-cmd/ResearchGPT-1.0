import { TextareaAutosizeProps } from 'react-textarea-autosize';
import { PlainObject, WOID } from './common';
import { DynamoKey } from './common';
import { SendMessagePropsT } from './messages';
import { UIServicesContainerI } from './services';
import { ReactElement } from 'react';

export type AgentConfigComponentTypeT = 'static' | 'generated';

export interface ComponentBasicI {
  type: AgentConfigComponentTypeT;
  placeholderProps: PlainObject;
  isStreaming: boolean;
  isStrictSchema: boolean;
  propsSchema: PlainObject;
  toolDescription: string;
}

interface AgentConfigurationBasicI {
  id: string;
  prompt: string;
  name: string;
  generatedComponents: GeneratedComponentI[];
  createdAt: number;
  updatedAt: number;
}

export type AgentConfigurationVMForUpdateT = WOID<
  Omit<AgentConfigurationVMI, 'createdAt' | 'updatedAt' | 'ownerId'>
>;

export interface GeneratedComponentI extends ComponentBasicI {
  type: 'generated';
  componentName: string;
  componentCode: string;
  id: string;
  prompt: string;
}

export type AgentConfigurationType = 'preview' | 'published';

interface AgentConfigurationBasicI {
  id: string;
  prompt: string;
  name: string;
  generatedComponents: GeneratedComponentI[];
  ownerId: string;
  type?: AgentConfigurationType;
}

// Interface for the published fields
interface AgentConfigurationPublishedFieldsI {
  publishTms: number;
  publishedBy: string;
}

export type ComponentConfigurationI = {
  componentName: string;
  name: string;
  description: string;
  schema: PlainObject;
  isStrictSchema: boolean;
  isStreaming: boolean;
};

type AgentConfigurationFields<T extends AgentConfigurationType> = T extends 'published'
  ? AgentConfigurationPublishedFieldsI
  : {};

export type AgentConfigurationVMI<T extends AgentConfigurationType = AgentConfigurationType> =
  AgentConfigurationBasicI & {
    components: ComponentConfigurationI[];
    publishedBy?: string;
    publishTms?: number;
  } & AgentConfigurationFields<T>;

export type AgentConfigurationsResult = {
  configurations: AgentConfigurationVMI[];
  lastKey: DynamoKey | undefined;
};

export type AgentConfigurationVMParamsT = Omit<WOID<AgentConfigurationVMI>, 'ownerId'>;

export type GeneratedComponentAPIT = {
  React: object;
  UIKit: object;
  IconsKit: object;
};

export type GenerateComponentRequestPayloadT = {
  configId: string;
  name: string;
  prompt: string;
};

export type UpdateAgentConfigurationActionPayloadT = Omit<AgentConfigurationVMI, 'components'>;

export interface ConversationInputProps extends TextareaAutosizeProps {
  isUserRequestPending: boolean;
  configId: string;
  recordingPanelClassName?: string;
  recordingButtonClassName?: string;
  inputClassName?: string;
  onSend: (text: string) => any;
}

export type AsArgumentsProps<T extends PlainObject = PlainObject> = {
  argumentsProps: T;
  services: UIServicesContainerI;
  handleSendMessage: (argobj: SendMessagePropsT) => void;
  renderConversationInput: (props?: Partial<ConversationInputProps>) => ReactElement;
  configId: string;
};

export type McpConfigT = {
  type: 'mcp';
  name: string;
  serverUrl: string;
  headers?: Record<string, string>;
};

export type ComponentConfigT = {
  type: 'component';
  componentName: string; // unique name, by which the component will be identified on UI
  name: string; // name that will be used in LLM tool
  description: string; // description that will be used in LLM tool
  parameters: Record<string, unknown>; // schema that will be used in LLM tool
  isStrictSchema: boolean; // if true, the schema will be strict
  isStreaming: boolean; // if true, the component will be streamed
};

export type ComponentConfigToUIMapT = {
  [componentName: string]: React.FC<any>; // map of component id to React component
};
