import { Agent, AgentInputItem, Model, StreamedRunResult } from "@openai/agents";
import ChatContentStream from "../../services/llm/content-stream";
import { MessageContent } from "../../services/llm/contents/chat-content";
import { MessagingMode, PreviewMessageT } from "../../types";
import { IToolRegistry } from "../tools/tool.registry";
import { Attachment } from "../../services/llm/interfaces";
import AgentState from "./agent-state";

export type ModelProvider = {
  getModel: (modelName: string) => Promise<Model>;
}

export type BeforeStopT = (
  stream: ChatContentStream,
  result: StreamedRunResult<AgentState, Agent<AgentState, any>>,
  agent: Agent<any, any>,
) => Promise<boolean>;

export interface CreateAgentParams {
  messagingMode: MessagingMode;
  initialTemplate: string;
  initialState: IAgentState;
  toolRegistry: IToolRegistry;
  beforeStop?: BeforeStopT;
}

export interface IAgentState {
  getUserQuery(): MessageContent;
  setError(error: Error): void;
  getError(): Error;
  increaseModelCallsCount(): void;
  getModelCallsCount(): number;
  increaseRetriesCount(): void;
  getRetriesCount(): number;
  getRemindersCount(): number;
  getFiles(): Attachment[];
  getRenderedMessages(): PreviewMessageT[];
  getUserSelectedEngine(): string;
  getResponseId(): string;
  getThinking(): { type: "enabled"; budget_tokens: number } | undefined;
  getConversationHistory(): AgentInputItem[];
  setConversationHistory(conversationHistory: AgentInputItem[]): void;
  hasConversationHistory(): boolean;
  buildMessages(): Promise<AgentInputItem[]>;
}