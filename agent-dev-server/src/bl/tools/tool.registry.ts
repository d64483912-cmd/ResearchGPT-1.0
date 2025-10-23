import ToolModel from "../../services/llm/function"; // Assuming function.ts is our ToolModel base

export interface IToolRegistry {
  registerTool(tool: ToolModel): void;
  getToolByName(name: string): ToolModel | undefined;
  getAllTools(): ToolModel[];
  getLlmTools(): { type: 'function'; function: any }[];
}

export class ToolRegistry implements IToolRegistry {
  private tools: Map<string, ToolModel> = new Map();

  public registerTool(tool: ToolModel): void {
    if (this.tools.has(tool.getName())) {
      console.warn(`Tool with name "${tool.getName()}" is already registered. Overwriting.`);
    }
    this.tools.set(tool.getName(), tool);
  }

  public registerTools(tools: ToolModel[]): void {
    tools.forEach((tool) => {
      this.registerTool(tool);
    });
  }

  public getToolByName(name: string): ToolModel | undefined {
    return this.tools.get(name);
  }

  public getAllTools(): ToolModel[] {
    return Array.from(this.tools.values());
  }

  // Add a method to get tools suitable for LLM function calling schema
  public getLlmTools(): { type: 'function'; function: any }[] {
    return this.getAllTools().map(tool => ({
      type: 'function',
      function: {
        name: tool.getName(),
        description: tool.getDescription(),
        parameters: tool.getParameters(), // Ensure parameters are correctly formatted
        strict: tool.isStrict,
      }
    }));
  }
} 