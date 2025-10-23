import ToolModel from '../../../services/llm/function';
import FunctionCall from '../../../services/llm/function-call';
import { hostedMcpTool } from '@openai/agents';

export interface McpConfig {
  serverLabel: string;
  serverUrl: string;
  headers?: Record<string, string>;
}

export default class McpToolModel extends ToolModel {
  private mcpConfig: McpConfig;

  constructor(config: McpConfig) {
    super({
      name: config.serverLabel,
      toolType: 'mcp',
    });

    this.mcpConfig = config;
  }

  toAgentSDKTool() {
    return hostedMcpTool({
      serverLabel: this.mcpConfig.serverLabel,
      serverUrl: this.mcpConfig.serverUrl,
      headers: this.mcpConfig.headers,
    });
  }

  async call(fnCall: FunctionCall<any>): Promise<string | null> {
    const args = fnCall.getParsedArguments();
    return 'MCP tool executed';
  }
}
