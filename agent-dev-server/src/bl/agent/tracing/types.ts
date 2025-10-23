/**
 * A union type representing any event that can be exported. It can be
 * either the root trace object or a span within that trace.
 */
export type OpenAiTraceEvent = OpenAiTrace | OpenAiTraceSpan;

/**
 * Represents the root trace object, containing metadata for the entire run.
 */
export interface OpenAiTrace {
  object: "trace";
  id: string;
  workflow_name: string;
  group_id: string | null;
  metadata: {
    agentId: string;
    userId: string;
  };
}

/**
 * Span data for a 'generation' event, which represents an LLM call.
 */
interface GenerationSpanData {
  type: "generation";
  model?: string;
  model_config?: Record<string, any>;
  input: any;
  output: any;
}

/**
 * Span data for a 'function' call, representing tool usage.
 */
interface FunctionSpanData {
  type: "function";
  name: string;
  input?: any;
  output?: any;
}

/**
 * Span data for an 'agent' step, which acts as a logical container for other spans.
 */
interface AgentSpanData {
  type: "agent";
  name: string;
  handoffs: any[];
  tools: string[];
  output_type: string;
}

/**
 * A union of all possible span data types, discriminated by the 'type' field.
 */
type SpanData = GenerationSpanData | FunctionSpanData | AgentSpanData;


// --- Main Span Interface ---

/**
 * Represents a single span within a trace. A span can be a generation,
 * a function call, or a logical agent step. The `span_data` field
 * is a discriminated union based on its `type` property.
 */
export interface OpenAiTraceSpan {
  object: "trace.span";
  id: string;
  trace_id: string;
  parent_id: string | null;
  started_at: string;
  ended_at: string;
  span_data: SpanData;
  error: string | null;
}