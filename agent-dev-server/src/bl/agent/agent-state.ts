import { AgentInputItem, user } from "@openai/agents";
import { UserContent } from "@openai/agents-core/types";

import { IAgentState } from "./interfaces";
import { PreviewMessageT } from "../../types";
import { Attachment, FileContentMask } from '../../files/interfaces';
import { ContentType, MessageContent } from "../../services/llm/contents/chat-content";
import FileContentEncoder from "../../files/file-content-encoder";
import { omitTextContentBySize } from "../../files/file-content-masks";


export type AgentStateParamsT = {
  userQuery: MessageContent;
  conversationHistory: AgentInputItem[];
  files: Attachment[];
  renderedMessages?: PreviewMessageT[];
  responseId: string;
  agentId: string;
};

export default class AgentState implements IAgentState {
  private modelCallsCount: number = 0;
  private remindersCount = 0;
  private retriesCount = 0;
  private error: Error = null;
  private files: Attachment[] = [];
  private renderedMessages: PreviewMessageT[];
  private responseId: string;
  private conversationHistory: AgentInputItem[];
  private userQuery: MessageContent;
  private userSelectedEngine: string = null;
  private agentId: string;
  private thinking?: {
    type: "enabled";
    budget_tokens: number;
  };

  private fileContentEncoder: FileContentEncoder;
  private fileContentMasks: FileContentMask[] = [];

  constructor({
    userQuery,
    conversationHistory = [],
    files = [],
    renderedMessages = [],
    responseId,
    agentId,
  }: AgentStateParamsT) {
    this.userQuery = userQuery;
    this.files = files;
    this.renderedMessages = renderedMessages;
    this.responseId = responseId;
    this.conversationHistory = conversationHistory;
    this.fileContentEncoder = new FileContentEncoder();
    this.fileContentMasks = [
      omitTextContentBySize(1024 * 1024 * 10),
    ]
    this.agentId = agentId;
  }

  getAgentId(): string {
    return this.agentId;
  }

  setAgentId(agentId: string) {
    this.agentId = agentId;
  }

  getUserQuery(): MessageContent {
    return this.userQuery;
  }

  getUserQueryText(): string | undefined {
    if (this.userQuery.type === ContentType.Audio) {
      return this.userQuery.content.text;
    }
    return this.userQuery?.content;
  }
  
  setError(error: Error) {
    this.error = error;
  }

  getError(): Error {
    return this.error;
  }

  getInitialComponents(): undefined {
    return undefined;
  }

  setConversationHistory(conversationHistory: AgentInputItem[]) {
    this.conversationHistory = conversationHistory;
  }

  getConversationHistory(): AgentInputItem[] {
    return this.conversationHistory;
  }

  increaseModelCallsCount(byNumber: number = 1) {
    this.modelCallsCount += byNumber;
  }

  getModelCallsCount() {
    return this.modelCallsCount;
  }

  increaseRetriesCount() {
    this.retriesCount += 1;
  }

  getRetriesCount() {
    return this.retriesCount;
  }

  getRemindersCount() {
    return this.remindersCount;
  }

  getFiles() {
    return this.files;
  }

  getRenderedMessages(): PreviewMessageT[] {
    return this.renderedMessages;
  }

  getUserSelectedEngine(): string {
    return this.userSelectedEngine;
  }

  getResponseId(): string {
    return this.responseId;
  }

  getThinking(): { type: "enabled"; budget_tokens: number } | undefined {
    return this.thinking;
  }

  hasConversationHistory(): boolean {
    return this.conversationHistory?.length > 0;
  }

  async buildMessages(): Promise<AgentInputItem[]> {
    const agentInputItems: AgentInputItem[] = [];
    
    if (this.hasConversationHistory()) {
      agentInputItems.push(...this.conversationHistory);
    }

    const content: UserContent[] = [];

    const userText = this.getUserQueryText() || "";
    if (userText) {
      content.push({
        type: "input_text",
        text: userText,
      });
    }
    
    if (this.files && this.files.length > 0) {
      for (const file of this.files) {
        const maskedFile = this.fileContentMasks.reduce((resultFile, mask) => mask(resultFile), file);
        const encodedFile = await this.fileContentEncoder.encode(maskedFile);
        const encoded = encodedFile.llmEncoded || [];

        encoded.forEach(({ contentType, data }) => {
          if (["text", "json"].includes(contentType)) {
            content.push({
              type: "input_text",
              text: `File name: ${file.name}\nFile content: ${data}`,
            });
          } else if (contentType === "base64_image") {
            content.push({
              type: "input_image",
              image: data,
            });
          }
        });
      }
    }
    
    agentInputItems.push(user(content));

    return agentInputItems;
  }
}
