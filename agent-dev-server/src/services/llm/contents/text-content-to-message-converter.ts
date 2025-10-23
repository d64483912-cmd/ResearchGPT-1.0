import { IChatContentToMessageConverter } from '../interfaces';
import { ChatContentT } from './chat-content';

/**
 * TextContentToMessageConverter converter specifically handles text-based content.
 * It takes an array of ChatContent objects with content type {@link ContentType#Text},
 * extracts the 'content' property from each object, and concatenates them into a single string.
 * This is useful for scenarios where you need to compile multiple pieces of text content into
 * one coherent message without any formatting or separation.
 */
class TextContentToMessageConverter implements IChatContentToMessageConverter {
  /**
     * Converts an array of ChatContent instances into a single string message
     * by concatenating their content.
     *
     * @param {ChatContent[]} content - An array of ChatContent instances to be converted.
     * @returns {string} A single string message composed of the concatenated
     * content of the ChatContent instances.
     */
  convert(content: ChatContentT[]): string {
    return content.map((it) => it.content).join('');
  }
}

export default TextContentToMessageConverter;
