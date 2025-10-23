import { IChatContentToMessageConverter } from '../interfaces';
import { ChatContentT, ToolContent } from './chat-content';

/**
 * ToolContentToMessageConverter converter specifically handles component-based content.
 * It takes an array of ChatContent objects with content type {@link ContentType#Tool},
 * extracts the 'content' property from each object, and concatenates them into a single string.
 * This is useful for scenarios where you need to compile multiple pieces of text content into
 * one coherent message without any formatting or separation.
 */
class ToolContentToMessageConverter implements IChatContentToMessageConverter {
  /**
     * Converts an array of ChatContent instances into a single message
     * by concatenating their content.
     *
     * @param {ChatContent[]} content - An array of ChatContent instances to be converted.
     * @returns {string} A single string message composed of the concatenated
     * content of the ChatContent instances.
     */
  convert(content: ChatContentT[]): string {
    return content.map((it: ChatContentT) => {
      const result: ToolContent = it as ToolContent;

      if (result.tool?.name === 'AssistantVoice') {
        const args = result.content as { text: string; }
        return `AssistantVoice: ${args.text}`
      } 

      if (result.tool?.name === 'SearchInternetTool') {
        const results = result.content.results;
        return `SearchInternetTool: ${JSON.stringify(results)}`
      }
 
      return result.content;
    }).join('');
  }
}

export default ToolContentToMessageConverter;
