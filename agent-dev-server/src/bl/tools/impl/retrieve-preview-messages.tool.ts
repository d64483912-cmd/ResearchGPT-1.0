import ToolModel from "../../../services/llm/function";
import FunctionCall from "../../../services/llm/function-call";
import ChatContentStream from "../../../services/llm/content-stream";
import { ComponentContent } from "../../../services/llm/contents/chat-content";
import AgentState from "../../agent/agent-state";
import { AgentMessageT, PreviewMessageT } from "../../../types";
import { RunContext } from "@openai/agents";

interface RetrievePreviewMessagesArgs {}

const COMPONENT_NAME = "RetrieveRenderedMessages";

export function prepareRenderedMessages(
  renderedMessages: PreviewMessageT[]
): string {
  const agentMessages = renderedMessages.filter((msg) => msg.type === 'Component') as AgentMessageT[];
  const results = agentMessages.map((msg) => {
    const text = `Component id: ${msg.id}\nComponent name: ${msg.componentName}\nComponent props: ${JSON.stringify(msg.content?.props)}`;
    return text;
  });

  return results.join('\n\n');
}

export function getPreparedPreviewMessages(
  state: { getRenderedMessages: () => PreviewMessageT[] }
): string {
  const previewMessages = state.getRenderedMessages();
  return prepareRenderedMessages(previewMessages);
} 

export class RetrievePreviewMessagesTool extends ToolModel<RetrievePreviewMessagesArgs> {
  constructor() {
    super({
      toolType: "function",
      name: COMPONENT_NAME,
      description: "Tool that retrieves the messages between the user and the agent being built.",
      isStreaming: false,
      parameters: {}
    });
  }

  async call(
    fnCall: FunctionCall<RetrievePreviewMessagesArgs>,
    contentStream: ChatContentStream,
    runContext: RunContext<AgentState>,
  ): Promise<string | null> {
    const state = runContext.context;
    const compressedPreviewMessages: string = getPreparedPreviewMessages(state);

    contentStream.append(
      new ComponentContent({
        messageId: fnCall.getId(),
        responseId: state.getResponseId(),
        content: {
          props: {
            messages: compressedPreviewMessages,
          },
          componentName: COMPONENT_NAME,
        },
      })
    );

    return null;
  }
}
