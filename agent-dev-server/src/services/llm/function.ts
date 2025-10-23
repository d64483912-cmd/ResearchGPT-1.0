import { parse } from "best-effort-json-parser";
import FunctionCall from "./function-call";
import ChatContentStream from "./content-stream";
import { RunContext, tool } from "@openai/agents";

import { AgentRunResult } from "../../bl/agent/agent.service";

export type FunctionParameters = Record<string, any>;

export type ToolType = "function" | "web_search" | "image_generation" | "mcp";


interface IToolModel {
  getName(): string;
  getDescription(): string;
  getParameters(): FunctionParameters;
  getToolType(): ToolType;
  call(
    fnCall: FunctionCall<any>,
    contentStream: ChatContentStream,
    runContext: RunContext<any>,
    runResult: AgentRunResult,
  ): Promise<any>;
  toAgentSDKTool(): any;
}

const defaultParsingFn = (args: string) => {
  try {
    return parse(args);
  } catch {
    return null;
  }
};

/**
 * Helper function to create function tools with placeholder execute method.
 */
export function componentTool(options: {
  name: string;
  description: string;
  parameters: FunctionParameters;
  strict?: boolean;
}): any {
  return tool({
    name: options.name,
    description: options.description,
    parameters: options.parameters as any,
    strict: options.strict ?? false,
    execute: async () => {
      return "placeholder";
    },
  });
}

/**
 * Base class for all tools in the system.
 * toAgentSDKTool() returns tool specification without execute method.
 * AgentService will add execute method based on tool type.
 */
export default abstract class ToolModel<T extends FunctionParameters = any> implements IToolModel {
  readonly name: string;
  readonly description: string;
  readonly parameters: FunctionParameters;
  readonly toolType: ToolType;
  readonly parsingFn: (args: string) => any;

  // Optional properties for backward compatibility
  public readonly isStrict: boolean;
  public readonly isStreaming: boolean;
  public readonly requiresAgenticFeedback: boolean;

  constructor(config: {
    toolType: ToolType;
    name: string;
    description?: string;
    parameters?: FunctionParameters;
    isStrict?: boolean;
    isStreaming?: boolean;
    requiresAgenticFeedback?: boolean;
    parsingFn?: (args: string) => any;
  }) {
    this.name = config.name;
    this.description = config.description;
    this.parameters = config.parameters;
    this.toolType = config.toolType;
    this.parsingFn = config.parsingFn || defaultParsingFn;

    this.isStrict = config.isStrict ?? false;
    this.isStreaming = config.isStreaming ?? false;
    this.requiresAgenticFeedback = config.requiresAgenticFeedback ?? false;
  }

  getName(): string {
    return this.name;
  }

  getDescription(): string {
    return this.description;
  }

  getParameters(): FunctionParameters {
    return this.isEmptySchema(this.parameters)
      ? { type: "object", properties: {} }
      : this.parameters;
  }

  getToolType(): ToolType {
    return this.toolType;
  }

  getParsingFn() {
    return this.parsingFn;
  }

  /**
   * Main execution method for the tool.
   * Receives full agent context including the actual UI content stream.
   */
  abstract call(
    fnCall: FunctionCall<T>,
    contentStream: ChatContentStream,
    runContext: RunContext<any>,
    runResult: AgentRunResult,
  ): Promise<any>;

  /**
   * Returns SDK tool specification without execute method.
   * AgentService will add execute method based on tool type.
   */
  toAgentSDKTool() {
    return componentTool({
      name: this.name,
      description: this.description,
      parameters: this.parameters,
      strict: this.isStrict,
    });
  }

  /**
   * Utility method to check if schema is empty
   */
  private isEmptySchema(schema: any): boolean {
    return (
      !schema ||
      Object.keys(schema).length === 0 ||
      (schema.type === "object" &&
        (!schema.properties || Object.keys(schema.properties).length === 0))
    );
  }
}
