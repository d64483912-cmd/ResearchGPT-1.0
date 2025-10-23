// Base error for agent-specific issues
export class AgentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AgentError';
    // Ensure stack trace is captured correctly
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AgentError);
    }
  }
}

// Error for when the LLM call times out
export class ModelCallTimeoutError extends AgentError {
  constructor() {
    super('LLM call timed out');
    this.name = 'ModelCallTimeoutError';
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ModelCallTimeoutError);
    }
  }
}

// Error for when a tool execution times out
export class ToolTimeoutError extends AgentError {
  public readonly toolName: string;
  constructor(toolName: string) {
    super(`Tool "${toolName}" execution timed out`);
    this.name = 'ToolTimeoutError';
    this.toolName = toolName;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ToolTimeoutError);
    }
  }
}

// You can add other specific error types here, e.g., ToolInputValidationError, etc. 