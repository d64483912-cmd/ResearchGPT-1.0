import {
  McpConfigurationT,
  MessagingMode,
  ToolConfigurationT,
} from '../../types';
import { ToolRegistry } from '../tools/tool.registry';
import { AssistantVoiceTool } from '../tools/impl/assistant-voice.tool';
import WebSearchToolModel from '../tools/impl/web-search-tool.model';
import ImageGenerationToolModel from '../tools/impl/image-generation-tool.model';
import { FinishOutputTool } from '../tools/impl/finish-output.tool';
import ComponentToolModel from '../tools/component-tool.model';
import McpToolModel from '../tools/impl/mcp-tool.model';
import { substituteEnvironmentVariable } from '../../util/environment-variables';

export class ToolRegistryFactory {
  static createToolRegistry(
    components: ToolConfigurationT[],
    messagingMode: MessagingMode,
    modelName: string
  ): ToolRegistry {
    const toolRegistry = new ToolRegistry();

    // Register core tools
    toolRegistry.registerTool(new AssistantVoiceTool());
    
    if (modelName.startsWith('gpt') || modelName.startsWith('o')) {
      toolRegistry.registerTool(new WebSearchToolModel());
      toolRegistry.registerTool(new ImageGenerationToolModel());
    }
    
    toolRegistry.registerTool(new FinishOutputTool());

    // Register tools provided by UI application
    components.forEach((component) => {
      if (component.type === 'mcp') {
        toolRegistry.registerTool(this.createMcpTool(component));
      } else {
        toolRegistry.registerTool(
          new ComponentToolModel({
            ...component,
            allowUpdate: messagingMode === MessagingMode.Website
          })
        );
      }
    });

    return toolRegistry;
  }

  private static createMcpTool(config: Omit<McpConfigurationT, 'type'>) {
    // In headers we may have variables like {{ZAPIER_MCP_TOKEN}}
    // We need to replace them with the actual values from the environment variables
    const variables = process.env;
    const headers = config.headers || {};
    const processedHeaders = Object.fromEntries(
      Object.entries(headers).map(([headerKey, headerValue]) => {
        return [
          headerKey,
          substituteEnvironmentVariable(headerValue, variables),
        ];
      })
    );

    const serverUrl = substituteEnvironmentVariable(
      config.serverUrl,
      variables
    );
    return new McpToolModel({
      serverLabel: config.serverLabel,
      serverUrl,
      headers: processedHeaders,
    });
  }
} 