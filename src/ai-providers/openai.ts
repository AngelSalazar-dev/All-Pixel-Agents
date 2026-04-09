import { BaseAIProvider, AIProviderConfig } from './base';
import OpenAI from 'openai';

export class OpenAIProvider extends BaseAIProvider {
  private client: OpenAI;

  constructor(config: AIProviderConfig) {
    super(config);
    this.client = new OpenAI({
      apiKey: config.apiKey,
    });
  }

  async sendMessage(message: string, history: any[] = []) {
    try {
      this.onEvent({ type: 'thinking', provider: 'openai' });

      const messages = [
        ...history,
        { role: 'user' as const, content: message }
      ];

      const completion = await this.client.chat.completions.create({
        model: this.config.model,
        messages: messages,
      });

      const response = {
        content: completion.choices[0]?.message?.content || '',
        provider: 'openai',
        model: this.config.model,
        usage: completion.usage,
      };

      this.onEvent({ type: 'response', provider: 'openai', response });
      return response;
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'openai', error: error.message });
      throw error;
    }
  }

  getAvailableModels(): string[] {
    return [
      'gpt-4',
      'gpt-4-turbo',
      'gpt-3.5-turbo',
      'gpt-4o',
      'gpt-4o-mini',
    ];
  }

  getProviderName(): string {
    return 'OpenAI';
  }
}
