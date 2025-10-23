import { IChatContentToMessageConverter } from "../interfaces";
import { ChatContentT, ComponentContent } from "./chat-content";

/**
 * ComponentContentToMessageConverter converter specifically handles component-based content.
 * It takes an array of ChatContent objects with content type {@link ContentType#Component},
 * extracts the 'content' property from each object, and concatenates them into a single string.
 * This is useful for scenarios where you need to compile multiple pieces of text content into
 * one coherent message without any formatting or separation.
 */
class ComponentContentToMessageConverter implements IChatContentToMessageConverter {
  /**
   * Converts an array of ChatContent instances into a single message
   * by concatenating their content.
   *
   * @param {ChatContent[]} content - An array of ChatContent instances to be converted.
   * @returns {string} A single string message composed of the concatenated
   * content of the ChatContent instances.
   */
  convert(content: ChatContentT[]): string {
    return content
      .map((it: ChatContentT) => {
        const content: ComponentContent = it as ComponentContent;

        const componentName = content.content.componentName;
        if (componentName === "UpdateInstruction") {
          const { newInstruction } = content.content.props;
          return `UpdateInstruction:\nUpdated instruction:${newInstruction}`;
        }

        if (componentName === "AssistantVoice") return "";

        return JSON.stringify(content.content);
      })
      .join("\n");
  }
}

export default ComponentContentToMessageConverter;
