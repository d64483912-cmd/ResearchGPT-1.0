import { ChatContentT, StateUpdateToolContent, TextContent } from "../../services/llm/contents/chat-content";
import ActionAgentPromptConfig from "./agent-prompt-config";

import RetryError from "../../errors/retry-error";
import BudgetError from "../../errors/budget-error";

import AgentState from "./agent-state";
import CancelableStream from "../../services/llm/cancellable-stream";
import ChatContentStream from "../../services/llm/content-stream";
import { generateRandomString } from "../../util/id";
import { IToolRegistry } from "../tools/tool.registry";
import { AgentService } from "./agent.service";
import { Agent, AgentInputItem, MaxTurnsExceededError, Model, ModelSettings, StreamedRunResult, ToolUseBehavior } from "@openai/agents";
import { BeforeStopT } from "./interfaces";
import { MessagingMode } from "../../types";

export type ActionAgentParamsT = {
  messagingMode: MessagingMode;
  initialState: AgentState;
  promptConfig: ActionAgentPromptConfig;
  toolRegistry: IToolRegistry;
  beforeStop?: BeforeStopT;
  model?: Model;
  modelSettings?: ModelSettings;
  resetToolChoice?: boolean;
};

export default class ActionAgent implements ActionAgent {
  private readonly state: AgentState;
  private readonly promptConfig: ActionAgentPromptConfig;
  private readonly toolRegistry: IToolRegistry;
  private readonly beforeStop: BeforeStopT;
  private readonly model: Model;
  private maxModelCallsCount = 25;
  private modelSettings: ModelSettings;
  private messagingMode: MessagingMode;
  private isDone: boolean = false;
  private resetToolChoice?: boolean;

  constructor(params: ActionAgentParamsT) {
    this.state = params.initialState;
    this.promptConfig = params.promptConfig;
    this.toolRegistry = params.toolRegistry;
    this.beforeStop = params.beforeStop;
    this.model = params.model;
    this.messagingMode = params.messagingMode;
    this.modelSettings = params.modelSettings;
    this.resetToolChoice = params.resetToolChoice;
  }

  async run(): Promise<CancelableStream<ChatContentT>> {
    const contentStream = new ChatContentStream();
    const chatContentResponseStream = new CancelableStream(async () => contentStream);

    chatContentResponseStream.on("abort", () => {
      this.stopProcessing(contentStream);
    });

    this.callAgent(contentStream);
    return chatContentResponseStream;
  }

  private getSystemTemplate() {
    return this.promptConfig.getInitialTemplate();
  }

  async callAgent(resultingStream: ChatContentStream) {
    while (!this.isDone) {
      try {
        const messages = await this.state.buildMessages();

        const agentService = new AgentService({
          state: this.state,
          toolRegistry: this.toolRegistry,
        });

        const { contentStream, result, agent } = await agentService.stream({
          maxTurns: this.maxModelCallsCount,
          instructions: this.getSystemTemplate(),
          model: this.model,
          messages,
          metadata: {
            agentId: this.state.getAgentId(),
            userId: 'unknown'
          },
          name: 'AI Agent',
          workflow: `Agent: ${this.state.getAgentId()}`,
          modelSettings: this.modelSettings,
          toolUseBehavior: this.getToolUseBehaviorByMessagingMode(this.messagingMode),
          resetToolChoice: this.resetToolChoice,
        });

        for await (const content of contentStream) {
          if (content) {
            content.responseId = this.state.getResponseId();
            if (!content.contentId) {
              content.contentId = generateRandomString(4);
            }
            resultingStream.append(content);
          }
        }

        if (result) {
          await this.processAgentHistory(result, resultingStream);
          this.state.increaseModelCallsCount(result.currentTurn);
        }

        if (this.beforeStop) {
          const shouldStop = await this.beforeStop(resultingStream, result, agent);
          if (shouldStop) {
            this.stopProcessing(resultingStream);
          }
        } else {
          this.stopProcessing(resultingStream);
        }

      } catch (error) {
        console.error("[ActionAgent] Error:", error);
        if (error instanceof RetryError) {
          this.stopProcessing(
            resultingStream,
            "We performed too many retries to complete the task."
          );
        } else if (error instanceof BudgetError) {
          this.stopProcessing(
            resultingStream,
            `I need more tokens to perform this task ${error.tokens} (${error.maxTokens}) available`
          );
        } else if (error instanceof MaxTurnsExceededError) {
          this.stopProcessing(resultingStream);
        } else {
          this.stopProcessing(resultingStream, "An unexpected error occurred.");
        }
      }
    }
  }

  private async processAgentHistory(
    result: StreamedRunResult<AgentState, Agent<AgentState, any>>,
    resultingStream: ChatContentStream
  ) {
    try {
      const history: AgentInputItem[] = result.history;
      if (!history) {
        return;
      }

      this.state.setConversationHistory(history);

      const stateUpdateTool: StateUpdateToolContent = new StateUpdateToolContent({
        messageId: generateRandomString(4),
        responseId: this.state.getResponseId(),
        content: {
          conversationHistory: history,
        },
      });

      resultingStream.append(stateUpdateTool);
    } catch (error) {
      console.error("[ActionAgent] Error processing agent history:", error);
    }
  }

  private stopProcessing(resultingStream: ChatContentStream, message?: string) {
    console.debug("[ActionAgent] Stopping processing");
    this.isDone = true;
    if (message) {
      resultingStream.append(
        new TextContent({
          messageId: generateRandomString(4),
          responseId: this.state.getResponseId(),
          content: message,
        })
      );
    }
    resultingStream.endStream();
  }

  private getToolUseBehaviorByMessagingMode(_messagingMode: MessagingMode): ToolUseBehavior {
    return { stopAtToolNames: ['FinishOutput'] };
  }
}
