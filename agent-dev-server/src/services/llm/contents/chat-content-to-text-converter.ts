import { ChatContentT, ContentType } from './chat-content';
import { IChatContentToMessageConverter } from '../interfaces';
import { groupContentsByType } from './utils';
import TextContentToMessageConverter from './text-content-to-message-converter';
import ComponentContentToMessageConverter from './component-content-to-message-converter';
import ToolContentToMessageConverter from './tool-content-to-message-converter';

export default class ChatContentToTextConverter {
  inputContentConverters = new Map<ContentType, IChatContentToMessageConverter>([
    [ContentType.Text, new TextContentToMessageConverter()],
    [ContentType.Component, new ComponentContentToMessageConverter()],
    [ContentType.Tool, new ToolContentToMessageConverter()],
  ]);

  convert(contents: ChatContentT[]) {
    const content = groupContentsByType(contents)
      .filter((group) => this.inputContentConverters.has(group[0].type))
      .map((group) => this.inputContentConverters.get(group[0].type).convert(group))
      .join('\n');

    return content;
  }
}
