/**
 * Base AI Provider Interface
 * All AI providers must implement this interface
 */

import { AIProviderConfig, Message, AIResponse } from '../types';

export abstract class BaseAIProvider {
  protected config: AIProviderConfig;
  protected onEvent: (event: any) => void;

  constructor(config: AIProviderConfig) {
    this.config = config;
    this.onEvent = config.onEvent || (() => {});
  }

  /**
   * Send a message to the AI and get a response
   */
  abstract sendMessage(message: string, history?: Message[]): Promise<AIResponse>;

  /**
   * Stream responses in real-time (optional)
   */
  async *streamMessage(message: string, history?: Message[]): AsyncGenerator<AIResponse> {
    // Default implementation - can be overridden
    const response = await this.sendMessage(message, history);
    yield response;
  }

  /**
   * Get available models for this provider
   */
  abstract getAvailableModels(): string[];

  /**
   * Get provider display name
   */
  abstract getProviderName(): string;

  /**
   * Cleanup resources (optional)
   */
  cleanup(): void {
    // Override if needed
  }
}
