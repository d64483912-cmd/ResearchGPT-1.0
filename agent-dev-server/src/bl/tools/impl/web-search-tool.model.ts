import ToolModel from '../../../services/llm/function';
import FunctionCall from '../../../services/llm/function-call';
import { webSearchTool } from '@openai/agents';

export interface WebSearchConfig {
  maxResults?: number;
  searchDepth?: 'basic' | 'advanced';
}

const TOOL_NAME = 'web_search_preview';

export default class WebSearchToolModel extends ToolModel {
  private webSearchConfig: WebSearchConfig;

  constructor(config: WebSearchConfig = {}) {
    super({
      toolType: 'web_search',
      name: TOOL_NAME,
    });
    this.webSearchConfig = config;
  }

  getWebSearchConfig(): WebSearchConfig {
    return this.webSearchConfig;
  }

  async call(fnCall: FunctionCall<any>): Promise<string | null> {
    throw new Error("Not called for hosted tool");
  }

  toAgentSDKTool(): any {
    return webSearchTool({
      searchContextSize: 'medium',
      name: TOOL_NAME,
    });
  }
}
