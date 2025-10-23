export type ActionAgentPromptConfigParamsT = {
  initialTemplate: string;
  maxRetriesCount?: number;
  maxModelCallsCount?: number;
};

export default class ActionAgentPromptConfig {
  private readonly initialTemplate: string;
  readonly maxRetriesCount: number;
  readonly maxModelCallsCount: number;

  constructor(params: ActionAgentPromptConfigParamsT) {
    this.initialTemplate = params.initialTemplate;
    this.maxRetriesCount = params.maxRetriesCount ?? 1;
    this.maxModelCallsCount = params.maxModelCallsCount ?? 3;
  }

  getInitialTemplate() {
    return this.initialTemplate;
  }
}
