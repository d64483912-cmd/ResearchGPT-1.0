import { Attachment } from "shared-types";

export enum ContentType {
  Audio = "audio",
  Text = "TXT",
  Tool = "Tool",
  Component = "Component",
}

export interface MessageContentBase {
  messageId: string;
  responseId?: string;
  type: ContentType;
}

export abstract class MessageContent implements MessageContentBase {
  messageId: string;
  responseId?: string;
  abstract type: ContentType;
  abstract content: any;
  
  static fromChatContent(chatContent: ChatContentT): MessageContent {
    if (chatContent.type === ContentType.Audio) {
      return new AudioContent({
        messageId: chatContent.messageId,
        responseId: chatContent.responseId,
        content: chatContent.content,
      });
    }

    if (chatContent.type === ContentType.Component) {
      return new ComponentContent({
        messageId: chatContent.messageId,
        responseId: chatContent.responseId,
        content: chatContent.content,
      });
    }

    return new TextContent({
      messageId: chatContent.messageId,
      responseId: chatContent.responseId,
      content: chatContent.content,
    });
  }

  constructor(params: { messageId: string; responseId?: string }) {
    this.messageId = params.messageId;
    this.responseId = params.responseId;
  }

  abstract copy(): MessageContent;
}

export class TextContent extends MessageContent {
  type: ContentType.Text = ContentType.Text;
  content: string;
  isReasoning?: boolean;

  constructor(params: { messageId: string; responseId?: string; content: string; isReasoning?: boolean }) {
    super(params);
    this.content = params.content;
    this.isReasoning = Boolean(params.isReasoning);
  }

  copy(): TextContent {
    return new TextContent({
      messageId: this.messageId,
      responseId: this.responseId,
      content: this.content,
    });
  }
}

// Audio content
export class AudioContent extends MessageContent {
  type: ContentType.Audio = ContentType.Audio;
  content: {
    data: string;
    text?: string;
  };

  constructor(params: {
    messageId: string;
    responseId?: string;
    content: { data: string; text?: string };
  }) {
    super(params);
    this.content = params.content;
  }

  copy(): AudioContent {
    return new AudioContent({
      messageId: this.messageId,
      responseId: this.responseId,
      content: { ...this.content },
    });
  }
}

export class ComponentContent extends MessageContent {
  type: ContentType.Component = ContentType.Component;
  content: {
    componentName: string;
    componentCode?: string;
    componentId?: string;
    props: Record<string, any>;
  };
  tool?: any;

  constructor(params: {
    messageId: string;
    responseId?: string;
    content: {
      componentName: string;
      componentCode?: string;
      componentId?: string;
      props: Record<string, any>;
    };
  }) {
    super(params);
    this.content = params.content;
  }

  copy(): ComponentContent {
    return new ComponentContent({
      messageId: this.messageId,
      responseId: this.responseId,
      content: { ...this.content, props: { ...this.content.props } },
    });
  }
}

export class UpdateInstructionContent extends MessageContent {
  type: ContentType.Component = ContentType.Component;
  content: {
    componentName: "UpdateInstruction";
    previousVersion?: string;
    props: {
      text: string;
      isLoading: boolean;
      newInstruction?: string;
      oldInstruction?: string;
      error?: string;
      isDone?: boolean;
    };
  };

  constructor(params: {
    messageId: string;
    responseId?: string;
    content: {
      componentName: "UpdateInstruction";
      previousVersion?: string;
      props: {
        text: string;
        isLoading: boolean;
        newInstruction?: string;
        oldInstruction?: string;
        error?: string;
      };
    };
  }) {
    super(params);
    this.content = params.content;
  }

  copy(): UpdateInstructionContent {
    return new UpdateInstructionContent({
      messageId: this.messageId,
      responseId: this.responseId,
      content: {
        ...this.content,
        props: { ...this.content.props },
      },
    });
  }
}


export class UpdateFileContent extends MessageContent {
  type: ContentType.Component = ContentType.Component;
  content: {
    componentName: "UpdateFile";
    previousVersion?: string;
    props: {
      text?: string;
      isLoading?: boolean;
      newContent?: string;
      previousContent?: string;
      path?: string;
      error?: string;
    };
  };

  constructor(params: {
    messageId: string;
    responseId?: string;
    content: {
      componentName: "UpdateFile";
      previousVersion?: string;
      props: {
        text?: string;
        isLoading?: boolean;
        newContent?: string;
        previousContent?: string;
        path?: string;
        error?: string;
      };
    };
  }) {
    super(params);
    this.content = params.content;
  }

  copy(): UpdateFileContent {
    return new UpdateFileContent({
      messageId: this.messageId,
      responseId: this.responseId,
      content: {
        ...this.content,
        props: { ...this.content.props },
      },
    });
  }
}

// Tool content
export class ToolContent extends MessageContent {
  type: ContentType.Tool = ContentType.Tool;
  tool: {
    name: string;
  };
  content: any;

  constructor(params: {
    messageId: string;
    responseId?: string;
    tool: { name: string };
    content: any;
  }) {
    super(params);
    this.tool = params.tool;
    this.content = params.content;
  }

  copy(): ToolContent {
    return new ToolContent({
      messageId: this.messageId,
      responseId: this.responseId,
      content: this.content,
      tool: { ...this.tool },
    });
  }
}

// State update tool content (specialized tool)
export class StateUpdateToolContent extends MessageContent {
  type: ContentType.Tool = ContentType.Tool;
  tool: {
    name: "StateUpdate";
  };
  content: {
    conversationHistory: any[];
  };

  constructor(params: {
    messageId: string;
    responseId?: string;
    content: { conversationHistory: any[] };
  }) {
    super(params);
    this.tool = { name: "StateUpdate" };
    this.content = params.content;
  }

  copy(): StateUpdateToolContent {
    return new StateUpdateToolContent({
      messageId: this.messageId,
      responseId: this.responseId,
      content: { conversationHistory: [...this.content.conversationHistory] },
    });
  }
}

export type MessageContentT =
  | TextContent
  | AudioContent
  | ComponentContent
  | UpdateInstructionContent
  | ToolContent
  | StateUpdateToolContent;

// Message classes
export interface MessageBase {
  role: "user" | "assistant";
  contents: MessageContent[];
  id?: string;
  uiText?: string;
  files?: Attachment[];
  responseId?: string;
}

export abstract class Message implements MessageBase {
  abstract role: "user" | "assistant";
  contents: MessageContent[];
  id?: string;
  uiText?: string;
  files?: Attachment[];
  responseId?: string;
  previousVersion?: string;

  constructor(params: MessageBase) {
    this.contents = params.contents;
    this.id = params.id;
    this.uiText = params.uiText;
    this.files = params.files;
    this.responseId = params.responseId;
  }

  abstract copy(): Message;
}

export class UserMessage extends Message {
  role: "user" = "user";
  contents: MessageContentT[];

  constructor(params: Omit<MessageBase, "role"> & { contents: MessageContentT[] }) {
    super({ ...params, role: "user" });
    this.contents = params.contents;
  }

  copy(): UserMessage {
    return new UserMessage({
      contents: this.contents.map((content) => content.copy() as MessageContentT),
      id: this.id,
      uiText: this.uiText,
      files: this.files ? [...this.files] : undefined,
      responseId: this.responseId,
    });
  }
}

export class AgentMessage extends Message {
  role: "assistant" = "assistant";
  contents: MessageContentT[];

  constructor(params: Omit<MessageBase, "role"> & { contents: MessageContentT[] }) {
    super({ ...params, role: "assistant" });
    this.contents = params.contents;
  }

  copy(): AgentMessage {
    return new AgentMessage({
      contents: this.contents.map((content) => content.copy() as MessageContentT),
      id: this.id,
      uiText: this.uiText,
      files: this.files ? [...this.files] : undefined,
      responseId: this.responseId,
    });
  }
}

export type MessageT = UserMessage | AgentMessage;

export type ChatContentT =
  | TextContent
  | AudioContent
  | ComponentContent
  | UpdateInstructionContent
  | ToolContent
  | StateUpdateToolContent;
