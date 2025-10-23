import ToolModel, { FunctionParameters, componentTool } from '../../services/llm/function';
import FunctionCall from '../../services/llm/function-call';
import { ComponentContent } from '../../services/llm/contents/chat-content';
import ChatContentStream from '../../services/llm/content-stream';

interface ComponentToolParams {
  name: string;
  description: string;
  parameters: FunctionParameters;
  componentName?: string;
  isStrict?: boolean;
  isStreaming?: boolean;
  requiresAgenticFeedback?: boolean;
  allowUpdate?: boolean;
}

/**
 * A specialized ToolModel for rendering UI components.
 * AgentService will add the execute method based on tool type.
 */
export default class ComponentToolModel<T extends FunctionParameters = any> extends ToolModel<T> {
  private readonly componentName: string;

  constructor(params: ComponentToolParams) {
    const componentName = params.componentName || params.name;
    if (params.allowUpdate) {
      params.parameters = ComponentToolModel.injectIdParameter(params.parameters);
    }
    super({
      name: params.name,
      description: params.description,
      parameters: params.parameters,
      toolType: 'function',
      isStrict: params.isStrict ?? false,
      isStreaming: params.isStreaming ?? true,
      requiresAgenticFeedback: params.requiresAgenticFeedback ?? false,
    });

    this.componentName = componentName;
  }

  async call(fnCall: FunctionCall<T>, contentStream: ChatContentStream): Promise<string | null> {
    const args = fnCall.getParsedArguments();
    contentStream.append(
      new ComponentContent({
        messageId: args?.componentId || fnCall.getId(),
        content: {
          componentName: this.componentName,
          props: args as any,
        },
      })
    );

    return 'displayed';
  }

  toAgentSDKTool(): any {
    return componentTool({
      name: this.getName(),
      description: this.getDescription(),
      parameters: this.getParameters(),
      strict: this.isStrict,
    });
  }

  /**
   * Static utility to inject component ID parameters into a schema
   * (keeping for backward compatibility)
   */
  static injectIdParameter(parameters: FunctionParameters): FunctionParameters {
    const props = (parameters as any).properties || {};
    const required = (parameters as any).required || [];
    
    return {
      ...parameters,
      properties: {
        ...props,
        componentId: {
          type: 'string',
          description: 'The unique ID of the component to update or create. Format: 6-letter string composed of uppercase letters and numbers.',
        },
        componentIdPopulated: {
          type: 'string',
          description: 'Defines if the component ID is already populated',
        },
      },
      required: [...required, 'componentId', 'componentIdPopulated'],
    };
  }

  /**
   * Get the actual component name that will be rendered
   */
  getComponentName(): string {
    return this.componentName;
  }
}
