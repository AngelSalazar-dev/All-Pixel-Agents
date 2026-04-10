/**
 * Claude (Anthropic) Provider Implementation
 */

import { BaseAIProvider } from './BaseAIProvider';
import { AIProviderConfig, Message, AIResponse } from '../types';

export class ClaudeProvider extends BaseAIProvider {
  private apiKey: string;

  constructor(config: AIProviderConfig) {
    super(config);
    this.apiKey = config.apiKey;
  }

  async sendMessage(message: string, history: Message[] = []): Promise<AIResponse> {
    try {
      this.onEvent({ type: 'thinking', provider: 'claude' });

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.config.model,
          max_tokens: 4096,
          messages: [
            ...history.filter(msg => msg.role === 'user' || msg.role === 'assistant'),
            { role: 'user', content: message }
          ],
        }),
      });

      const data: any = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to get response from Claude');
      }

      const content = data.content?.[0]?.text || '';

      const result: AIResponse = {
        content,
        provider: 'claude',
        model: this.config.model,
        usage: data.usage,
      };

      this.onEvent({ type: 'response', provider: 'claude', response: result });
      return result;
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'claude', error: error.message });
      throw error;
    }
  }

  getAvailableModels(): string[] {
    return [
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307',
      'claude-3-5-sonnet-20241022',
    ];
  }

  getProviderName(): string {
    return 'Claude (Anthropic)';
  }
}
