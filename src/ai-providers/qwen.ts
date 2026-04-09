import { BaseAIProvider, AIProviderConfig } from './base';
import OpenAI from 'openai';

export class QwenProvider extends BaseAIProvider {
  private client: OpenAI;

  constructor(config: AIProviderConfig) {
    super(config);
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    });
  }

  async sendMessage(message: string, history: any[] = []) {
    try {
      this.onEvent({ type: 'thinking', provider: 'qwen' });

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
        provider: 'qwen',
        model: this.config.model,
        usage: completion.usage,
      };

      this.onEvent({ type: 'response', provider: 'qwen', response });
      return response;
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'qwen', error: error.message });
      throw error;
    }
  }

  getAvailableModels(): string[] {
    return [
      'qwen-turbo',
      'qwen-plus',
      'qwen-max',
      'qwen-long',
      'qwen-vl-max',
      'qwen-coder-plus',
    ];
  }

  getProviderName(): string {
    return 'Qwen (Alibaba)';
  }
}
