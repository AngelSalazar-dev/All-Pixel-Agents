/**
 * Google Gemini Provider Implementation
 */

import { BaseAIProvider } from './BaseAIProvider';
import { AIProviderConfig, Message, AIResponse } from '../types';

export class GeminiProvider extends BaseAIProvider {
  private apiKey: string;

  constructor(config: AIProviderConfig) {
    super(config);
    this.apiKey = config.apiKey;
  }

  async sendMessage(message: string, history: Message[] = []): Promise<AIResponse> {
    try {
      this.onEvent({ type: 'thinking', provider: 'gemini' });

      // Build content from history
      const contents = history.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      }));

      // Add current message
      contents.push({
        role: 'user',
        parts: [{ text: message }],
      });

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.config.model}:generateContent?key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents,
          }),
        }
      );

      const data: any = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to get response from Gemini');
      }

      const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

      const result: AIResponse = {
        content,
        provider: 'gemini',
        model: this.config.model,
      };

      this.onEvent({ type: 'response', provider: 'gemini', response: result });
      return result;
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'gemini', error: error.message });
      throw error;
    }
  }

  getAvailableModels(): string[] {
    return [
      'gemini-1.5-pro',
      'gemini-1.5-flash',
      'gemini-2.0-flash',
      'gemini-2.0-flash-lite',
      'gemini-2.0-pro-exp',
    ];
  }

  getProviderName(): string {
    return 'Google Gemini';
  }
}
