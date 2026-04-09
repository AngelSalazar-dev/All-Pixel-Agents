/**
 * Base AI Provider Interface
 * All AI providers must implement this interface
 */
export interface AIProviderConfig {
  apiKey: string;
  model: string;
  onEvent?: (event: any) => void;
}

export abstract class BaseAIProvider {
  protected config: AIProviderConfig;
  protected onEvent: (event: any) => void;

  constructor(config: AIProviderConfig) {
    this.config = config;
    this.onEvent = config.onEvent || (() => {});
  }

  abstract sendMessage(message: string, history?: any[]): Promise<any>;
  abstract getAvailableModels(): string[];
  abstract getProviderName(): string;

  cleanup(): void {
    // Override if needed
  }
}
