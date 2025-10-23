import ToolModel from '../../../services/llm/function';
import FunctionCall from '../../../services/llm/function-call';
import ChatContentStream from '../../../services/llm/content-stream';
import AgentState from '../../agent/agent-state';
import { imageGenerationTool } from '@openai/agents';
import { ComponentContent } from '../../../services/llm/contents/chat-content';

export interface ImageGenerationConfig {
  quality?: 'low' | 'high';
  partialImages?: number;
  model?: string;
}

export default class ImageGenerationToolModel extends ToolModel {
  private imageGenerationConfig: ImageGenerationConfig;

  constructor(config: ImageGenerationConfig = {}) {
    super({
      name: 'image_generation',
      toolType: 'image_generation',
    });

    this.imageGenerationConfig = config;
  }

  getImageGenerationConfig(): ImageGenerationConfig {
    return this.imageGenerationConfig;
  }

  toAgentSDKTool(): any {
    return imageGenerationTool({
      name: 'image_generation',
      partialImages: 3,
    });
  }

  async call(
    fnCall: FunctionCall<any>,
    contentStream: ChatContentStream,
  ): Promise<string | null> {
    const args = fnCall.getParsedArguments();

    const { image } = args;

    contentStream.append(
      new ComponentContent({
        messageId: fnCall.getId(),
        content: {
          componentName: 'Card',
          props: {
            imageSrc: 'data:image/png;base64,' + image,
          },
        },
      })
    );

    return 'displayed';
  }
}
