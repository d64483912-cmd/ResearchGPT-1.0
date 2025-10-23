import {
  Langfuse,
  LangfuseSpanClient,
  LangfuseGenerationClient,
} from "langfuse";
import { TracingExporter } from "@openai/agents-core";
import type { Span } from "@openai/agents-core/dist/tracing/spans";
import type { Trace } from "@openai/agents-core/dist/tracing/traces";
import { OpenAiTrace, OpenAiTraceEvent, OpenAiTraceSpan } from "./types";

type LangfuseExporterServiceParams = {
  client: Langfuse;
  appName: string;
}

export class LangfuseExporterService implements TracingExporter {
  private langfuse: Langfuse;
  private appName: string;

  constructor(params: LangfuseExporterServiceParams) {
    this.langfuse = params.client;
    this.appName = params.appName;
  }

  /**
   * Exports a batch of traces and spans to Langfuse. This method is called
   * automatically by the BatchTraceProcessor from the OpenAI Agents SDK.
   * @param items An array of Trace and Span class instances.
   */
  public async export(items: (Trace | Span<any>)[]): Promise<void> {
    const jsonData = items.map((item) => item.toJSON());
    const tracesById = this.groupEventsByTraceId(jsonData as OpenAiTraceEvent[]);

    for (const [traceId, events] of tracesById.entries()) {
      try {
        await this.processSingleTrace(events);
      } catch (error) {
        console.error(`[LangfuseExporter] Failed to process trace ${traceId}:`, error);
      }
    }
  }

  /**
   * Groups a flat list of trace and span events by their trace ID.
   */
  private groupEventsByTraceId(events: OpenAiTraceEvent[]): Map<string, OpenAiTraceEvent[]> {
    const tracesById = new Map<string, OpenAiTraceEvent[]>();

    for (const event of events) {
      const traceId = event.object === "trace" ? event.id : event.trace_id;
      if (!tracesById.has(traceId)) {
        tracesById.set(traceId, []);
      }
      tracesById.get(traceId)!.push(event);
    }

    return tracesById;
  }

  /**
   * Processes all events belonging to a single trace.
   */
  private async processSingleTrace(traceEvents: OpenAiTraceEvent[]): Promise<void> {
    // Separate traces from spans
    const traces = traceEvents.filter(event => event.object === "trace") as OpenAiTrace[];
    const spans = traceEvents.filter(event => event.object === "trace.span") as OpenAiTraceSpan[];

    // Process traces first
    for (const trace of traces) {
      this.createTrace(trace);
    }

    // Build tree structure and process spans in hierarchical order
    const orderedSpans = this.buildSpanHierarchy(spans);
    for (const span of orderedSpans) {
      this.processSpan(span);
    }
  }

  private createTrace(traceData: OpenAiTrace): void {
    this.langfuse.trace({
      id: traceData.id,
      name: traceData.workflow_name,
      userId: traceData.metadata?.userId,
      environment: this.appName,
      metadata: {
        agentId: traceData.metadata?.agentId,
      },
    });
  }

  private processSpan(
    spanData: OpenAiTraceSpan,
  ): void {
    // If a trace object wasn't in this batch, create one on-the-fly
    

    const traceId = spanData.trace_id;
    const parentId = spanData.parent_id;
    let createdItem: LangfuseSpanClient | LangfuseGenerationClient | null = null;

    switch (spanData.span_data.type) {
      case "generation":
        createdItem = this.langfuse.generation({
          id: spanData.id,
          name: `generation-${spanData.id.slice(0, 8)}`,
          startTime: new Date(spanData.started_at),
          endTime: new Date(spanData.ended_at),
          model: spanData.span_data.model,
          modelParameters: spanData.span_data.model_config,
          input: spanData.span_data.input,
          output: spanData.span_data.output,
          usage: spanData.span_data.output?.[0]?.usage,
          metadata: { object: spanData.object, spanType: spanData.span_data.type },
          parentObservationId: parentId,
          traceId,
        });
        break;
      case "function":
      case "agent":
        createdItem = this.langfuse.span({
          id: spanData.id,
          name: spanData.span_data.name,
          startTime: new Date(spanData.started_at),
          endTime: new Date(spanData.ended_at),
          input:
            spanData.span_data.type === "function" && spanData.span_data.input
              ? JSON.parse(spanData.span_data.input)
              : undefined,
          output: spanData.span_data.type === "function" ? spanData.span_data.output : undefined,
          metadata: { object: spanData.object, ...spanData.span_data },
          parentObservationId: parentId,
          traceId,
        });
        break;
    }

    if (createdItem) {
      if (spanData.error) {
        createdItem.update({ level: "ERROR", statusMessage: spanData.error });
      }
    }
  }


  
  /**
   * Builds a hierarchical tree from spans and returns them in parent-to-child order.
   */
  private buildSpanHierarchy(spans: OpenAiTraceSpan[]): OpenAiTraceSpan[] {
    // Create a map for quick lookup
    const spanMap = new Map<string, OpenAiTraceSpan>();
    spans.forEach(span => spanMap.set(span.id, span));

    // Build children map
    const childrenMap = new Map<string | null, OpenAiTraceSpan[]>();
    
    spans.forEach(span => {
      const parentId = span.parent_id || null; // null for root spans
      if (!childrenMap.has(parentId)) {
        childrenMap.set(parentId, []);
      }
      childrenMap.get(parentId)!.push(span);
    });

    // Find effective root spans: spans with no parent_id OR spans whose parents are not in this batch
    const effectiveRoots: string[] = [];
    
    // Add true root spans (no parent_id)
    const trueRoots = childrenMap.get(null) || [];
    effectiveRoots.push(...trueRoots.map(span => span.id));
    
    // Add orphaned spans (parent not in current batch)
    spans.forEach(span => {
      if (span.parent_id && !spanMap.has(span.parent_id)) {
        effectiveRoots.push(span.id);
      }
    });

    // Traverse tree depth-first starting from all effective root spans
    const result: OpenAiTraceSpan[] = [];
    const processed = new Set<string>();
    
    const traverse = (spanId: string) => {
      if (processed.has(spanId)) return;
      
      const span = spanMap.get(spanId);
      if (!span) return;
      
      processed.add(spanId);
      result.push(span);
      
      // Process children
      const children = childrenMap.get(spanId) || [];
      for (const child of children) {
        traverse(child.id);
      }
    };

    // Start traversal from all effective roots
    for (const rootId of effectiveRoots) {
      traverse(rootId);
    }

    return result;
  }
}
