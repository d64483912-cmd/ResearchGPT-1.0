/**
 * Represents a function call with its arguments and metadata.
 */
export default class FunctionCall<T = any> {
  public readonly id: string;
  public readonly name: string;
  public readonly rawArgs: string;
  public readonly parsedArgs: T;
  public readonly metadata: Record<string, any>;
  public readonly isStreaming: boolean;
  public readonly finishReason: string;

  constructor(params: {
    id: string;
    name: string;
    rawArgs?: string;
    parsedArgs?: T;
    metadata?: Record<string, any>;
    isStreaming?: boolean;
    finishReason?: string;
  }) {
    this.id = params.id;
    this.name = params.name;
    this.rawArgs = params.rawArgs ?? JSON.stringify(params.parsedArgs);
    this.parsedArgs = params.parsedArgs;
    this.metadata = params.metadata ?? {};
    this.isStreaming = params.isStreaming ?? false;
    this.finishReason = params.finishReason ?? "completed";
  }

  getId(): string {
    return this.id;
  }

  getName(): string {
    return this.name;
  }

  getRawArguments(): string {
    return this.rawArgs;
  }

  getMetadata(): Record<string, any> {
    return this.metadata;
  }

  getMetadataValue<V = any>(key: string): V | undefined {
    return this.metadata[key] as V;
  }

  getParsedArguments(): T {
    return this.parsedArgs;
  }

  getIsStreaming(): boolean {
    return this.isStreaming;
  }

  getFinishReason(): string | null {
    return this.metadata?.finishReason ?? "completed";
  }

  getIndex(): number {
    return this.metadata?.index ?? 0;
  }

  /**
   * Create a new FunctionCall with additional metadata
   */
  withMetadata(additionalMetadata: Record<string, any>): FunctionCall<T> {
    return new FunctionCall({
      id: this.id,
      name: this.name,
      parsedArgs: this.parsedArgs,
      rawArgs: this.rawArgs,
      metadata: { ...this.metadata, ...additionalMetadata },
    });
  }

  /**
   * Create a copy with different arguments
   */
  withArguments<U>(newArguments: U): FunctionCall<U> {
    return new FunctionCall({
      id: this.id,
      name: this.name,
      parsedArgs: newArguments,
      rawArgs: JSON.stringify(newArguments),
      metadata: this.metadata,
    });
  }
}
