import ToolModel from "../../../services/llm/function";
import FunctionCall from "../../../services/llm/function-call";
import ChatContentStream from "../../../services/llm/content-stream";
import { ToolContent } from "../../../services/llm/contents/chat-content";
import AgentState from "../../agent/agent-state";
import { RunContext } from "@openai/agents";

export class FinishOutputTool extends ToolModel<{}> {
  constructor() {
    super({
      name: "FinishOutput",
      description: "Call this tool when you have completed generating UI output and want to deliver it to the user.",
      parameters: {
        type: "object",
        properties: {
          reason: {
            type: "string",
            description: "Short reason why agent must stop working and return the control to the user.",
          },
        },
        additionalProperties: false,
        required: ["reason"],
      },
      toolType: "function",
    });
  }

  async call(
    fnCall: FunctionCall<{}>,
    contentStream: ChatContentStream,
    runContext: RunContext<AgentState>
  ): Promise<string | null> {
    const state = runContext.context;

    if (!fnCall.getFinishReason()) {
      return null;
    }

    const args = fnCall.getParsedArguments() as { reason: string };

    // Forward a minimal ToolContent so clients know the run ended via this tool.
    contentStream.append(
      new ToolContent({
        messageId: fnCall.getId(),
        responseId: state.getResponseId(),
        tool: { name: "FinishOutput" },
        content: args.reason,
      })
    );

    return null;
  }
} 