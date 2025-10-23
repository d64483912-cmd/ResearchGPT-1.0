import ToolModel from "../../../services/llm/function";
import FunctionCall from "../../../services/llm/function-call";
import ChatContentStream from "../../../services/llm/content-stream";
import { ToolContent } from "../../../services/llm/contents/chat-content";
import AgentState from "../../agent/agent-state";
import { RunContext } from "@openai/agents";

interface AssistantVoiceArgs {
  text?: string;
}

export class AssistantVoiceTool extends ToolModel<AssistantVoiceArgs> {
  constructor() {
    super({
      name: "AssistantVoice",
      description: "API to provide voice response to user question",
      parameters: {
        type: "object",
        properties: {
          text: {
            type: "string",
            description: "Answer to user question",
          },
        },
        additionalProperties: false,
        required: ["text"],
      },
      toolType: "function",
    });
  }

  async call(
    fnCall: FunctionCall<AssistantVoiceArgs>,
    contentStream: ChatContentStream,
    runContext: RunContext<AgentState>,
    
  ): Promise<string | null> {
    const state = runContext.context;
    const args = fnCall.getParsedArguments();
    
    if (!fnCall.getFinishReason()) {
      return null;
    }
    
    contentStream.append(
      new ToolContent({
        messageId: fnCall.getId(),
        responseId: state.getResponseId(),
        tool: {
          name: "AssistantVoice",
        },
        content: {
          props: { text: args.text },
          messageId: fnCall.getId(),
        },
      })
    );

    return null;
  }
}
