import {
  Agent,
  StreamedRunResult,
  RunStreamEvent,
  RunToolCallItem,
  AgentInputItem,
  RunState,
  tool,
  ToolUseBehavior,
  RunContext,
  ModelSettings,
  Runner,
} from '@openai/agents';

import { IToolRegistry } from '../tools/tool.registry';
import ChatContentStream from '../../services/llm/content-stream';
import { TextContent } from '../../services/llm/contents/chat-content';
import FunctionCall from '../../services/llm/function-call';
import { generateRandomString } from '../../util/id';
import ToolModel from '../../services/llm/function';
import { parse } from 'best-effort-json-parser';

import AgentState from './agent-state';
import { Model } from '@openai/agents';

export interface AgentServiceConfig {
  toolRegistry: IToolRegistry;
  state: AgentState;
}

export type AgentRunResult = StreamedRunResult<
  AgentState,
  Agent<AgentState, any>
>;
export type AgentRunState = RunState<AgentState, Agent<AgentState, any>>;

export interface AgentRunOptions {
  // Required parameters
  model: string | Model;
  instructions: string;
  messages: string | AgentInputItem[] | AgentRunState;
  // Optional parameters
  name?: string;
  stream?: boolean;
  maxTurns?: number;
  toolUseBehavior?: ToolUseBehavior;
  modelSettings?: ModelSettings;
  metadata?: Record<string, any>;
  workflow?: string;
  resetToolChoice?: boolean;
}

/**
 * Unified service for working with OpenAI Agents SDK.
 * Sets execute methods based on tool type and manages context passing.
 */
export class AgentService {
  private config: AgentServiceConfig;
  private toolModelMap: Map<string, ToolModel> = new Map();
  private agent: Agent<AgentState, any> | null = null;
  private currentRunResult: AgentRunResult | null = null;

  constructor(config: AgentServiceConfig) {
    this.config = config;
    this.buildToolModelMap();
  }

  async stream(options: AgentRunOptions): Promise<{
    contentStream: ChatContentStream;
    result: AgentRunResult | null;
    agent: Agent<AgentState, any> | null;
  }> {
    const contentStream = new ChatContentStream();

    this.agent = new Agent<AgentState, any>({
      model: options.model || 'gpt-4.1',
      name: options.name || 'Assistant',
      instructions: options.instructions,
      tools: this.createAgentSDKTools(contentStream),
      toolUseBehavior: options.toolUseBehavior,
      modelSettings: options.modelSettings,
      resetToolChoice: options.resetToolChoice,
    });

    try {
      const runner = new Runner({
        traceMetadata: options.metadata,
        workflowName: options.workflow,
        tracingDisabled: process.env.MODEL_TRACING_KEY ? false : true,
      });
      const runResult = await runner.run(this.agent, options.messages, {
        stream: true,
        maxTurns: options.maxTurns || 20,
        context: this.config.state,
      });

      // @Override result implementation until
      // https://github.com/openai/openai-agents-js/pull/148
      // is merged
      // @ts-ignore
      runResult.completed.catch((err) => {
        console.error('Agent stream error:', err);
      });
      this.currentRunResult = runResult;
      this.processAgentStream(this.currentRunResult, contentStream).catch(
        () => {
          // Ignore error
        }
      );

      return { contentStream, result: runResult, agent: this.agent };
    } catch (error) {
      console.error('Agent stream error:', error);
      this.handleError(
        contentStream,
        'An error occurred while processing your request.'
      );
      return { contentStream, result: null, agent: null };
    }
  }

  private buildToolModelMap(): void {
    this.toolModelMap.clear();
    for (const toolModel of this.config.toolRegistry.getAllTools()) {
      this.toolModelMap.set(toolModel.getName(), toolModel);
    }
  }

  private createAgentSDKTools(contentStream: ChatContentStream): any[] {
    const tools: any[] = [];

    for (const toolModel of this.config.toolRegistry.getAllTools()) {
      try {
        const sdkTool = toolModel.toAgentSDKTool();

        if (toolModel.getToolType() === 'function') {
          tools.push(
            tool({
              name: toolModel.getName(),
              description: toolModel.getDescription(),
              parameters: toolModel.getParameters() as any,
              strict: toolModel.isStrict,
              execute: async (args: any, context: RunContext<AgentState>) => {
                const functionCall = new FunctionCall({
                  id: generateRandomString(4),
                  name: toolModel.getName(),
                  rawArgs: JSON.stringify(args),
                  parsedArgs: args,
                  finishReason: 'completed',
                });
                const result = await toolModel.call(
                  functionCall,
                  contentStream,
                  context,
                  this.currentRunResult!
                );
                return result || 'Tool executed successfully';
              },
            })
          );

          continue;
        }

        tools.push(sdkTool);
      } catch (error) {
        console.error(
          `Error creating SDK tool for ${toolModel.getName()}:`,
          error
        );
      }
    }

    return tools;
  }

  private async processAgentStream(
    stream: StreamedRunResult<AgentState, Agent<AgentState, any>>,
    contentStream: ChatContentStream
  ): Promise<void> {
    try {
      const promises: Promise<any>[] = [];
      for await (const event of stream) {
        const promise = this.handleStreamEvent(event, contentStream, stream);
        promises.push(promise);
      }
      await Promise.all(promises);
      await stream.completed;

      contentStream.endStream();
    } catch (error) {
      console.error('Stream processing error:', error);
      contentStream.endStream();
    }
  }

  private async handleStreamEvent(
    event: RunStreamEvent,
    contentStream: ChatContentStream,
    stream: AgentRunResult
  ): Promise<void> {
    if (event.type === 'run_item_stream_event') {
      switch (event.item.type) {
        case 'message_output_item':
          // this.handleTextOutput(event.item.content, contentStream, event.item.rawItem.id);
          break;
        case 'reasoning_item':
          const contents = event.item.rawItem.content;
          if (contents.length > 0) {
            const text = contents.map((item) => item.text).join('');
            await this.handleTextOutput(
              text,
              contentStream,
              event.item.rawItem.id
            );
          }
          break;
        case 'tool_call_item':
          await this.handleToolCall(event.item, contentStream, stream);
          break;
      }
    } else if (event.type === 'raw_model_stream_event') {
      if (event.data.type === 'output_text_delta') {
        const delta = event.data.delta;
        const id = event.data.providerData?.item_id;
        this.handleTextOutput(delta, contentStream, id);
      }
    }
  }

  private handleTextOutput(
    content: string,
    contentStream: ChatContentStream,
    id: string,
    isReasoning?: boolean
  ): void {
    const responseId = this.config.state.getResponseId();
    contentStream.append(
      new TextContent({
        messageId: id,
        responseId: responseId,
        content: content,
        isReasoning,
      })
    );
  }

  private async handleToolCall(
    toolCallItem: RunToolCallItem,
    contentStream: ChatContentStream,
    stream: AgentRunResult
  ): Promise<void> {
    const rawItem = toolCallItem.rawItem;
    console.log('Tool call item:', JSON.stringify(rawItem, null, 2));

    const toolName = this.extractToolName(rawItem);
    const toolModel = this.toolModelMap.get(toolName);

    if (!toolModel) {
      console.debug(`No ToolModel found for tool: ${toolName}`);
      return;
    }

    if (toolModel.getToolType() === 'function') {
      return;
    }

    const functionCall = this.createFunctionCall(rawItem, toolModel);

    try {
      await toolModel.call(
        functionCall,
        contentStream,
        stream.state._context,
        stream
      );
    } catch (error) {
      console.error(`Error executing tool ${toolName}:`, error);
      this.handleToolError(toolName, contentStream);
    }
  }

  private extractToolName(rawItem: any): string {
    if (rawItem.type === 'function_call') {
      return rawItem.name;
    } else if (rawItem.type === 'hosted_tool_call') {
      return rawItem.name;
    }

    return rawItem.name || 'unknown';
  }

  private createFunctionCall(
    rawItem: RunToolCallItem['rawItem'],
    toolModel: ToolModel
  ): FunctionCall {
    let args: any = {};

    if (rawItem.type === 'hosted_tool_call') {
      args = rawItem.output || {};
    } else if (rawItem.type === 'function_call') {
      args = parse(rawItem.arguments || '{}');
    }

    return new FunctionCall({
      id: rawItem.id || generateRandomString(4),
      name: toolModel.getName(),
      rawArgs: JSON.stringify(args),
      parsedArgs: args,
      metadata: {
        rawItem,
        toolType: toolModel.getToolType(),
      },
    });
  }

  private handleError(
    contentStream: ChatContentStream,
    message?: string
  ): void {
    const responseId = this.config.state.getResponseId();
    if (message) {
      contentStream.append(
        new TextContent({
          messageId: `${responseId}-${generateRandomString(4)}`,
          responseId: responseId,
          content: message,
        })
      );
    }
    contentStream.endStream();
  }

  private handleToolError(
    toolName: string,
    contentStream: ChatContentStream
  ): void {
    const responseId = this.config.state.getResponseId();
    contentStream.append(
      new TextContent({
        messageId: `${responseId}-${generateRandomString(4)}`,
        responseId: responseId,
        content: `Error executing tool: ${toolName}`,
      })
    );
  }

  /**
   * Get tool statistics
   */
  getToolStats(): { toolName: string; toolType: string }[] {
    return Array.from(this.toolModelMap.entries()).map(([name, tool]) => ({
      toolName: name,
      toolType: tool.getToolType(),
    }));
  }
}
