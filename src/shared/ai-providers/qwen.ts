import { BaseAIProvider } from './base.js';
import OpenAI from 'openai';

export class QwenProvider extends BaseAIProvider {
  client: OpenAI;
  model: string;

  constructor(config: any) {
    super(config);
    // Qwen uses OpenAI-compatible API format via DashScope
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    });
    this.model = config.model || 'qwen-turbo';
  }

  async sendMessage(message: string, history: any[] = []): Promise<any> {
    try {
      this.onEvent({ type: 'thinking', provider: 'qwen' });

      const messages = [
        ...history,
        { role: 'user', content: message }
      ];

      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: messages as any[],
      });

      const response = {
        content: completion.choices[0]?.message?.content || '',
        provider: 'qwen',
        model: this.model,
        usage: completion.usage,
      };

      this.onEvent({ type: 'response', provider: 'qwen', response });
      return response;
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'qwen', error: error.message });
      throw error;
    }
  }

  async *streamMessage(message: string, history: any[] = []): AsyncGenerator<any> {
    try {
      this.onEvent({ type: 'thinking', provider: 'qwen' });

      const messages = [
        ...history,
        { role: 'user', content: message }
      ];

      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages: messages as any[],
        stream: true,
      });

      let fullContent = '';
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        fullContent += content;
        
        this.onEvent({ 
          type: 'stream-chunk', 
          provider: 'qwen', 
          content,
          fullContent 
        });
        
        yield {
          content,
          fullContent,
          provider: 'qwen',
          done: false,
        };
      }

      this.onEvent({ type: 'stream-done', provider: 'qwen', content: fullContent });
      yield {
        content: fullContent,
        fullContent,
        provider: 'qwen',
        done: true,
      };
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'qwen', error: error.message });
      throw error;
    }
  }

  getAvailableModels() {
    return [
      'qwen-turbo',
      'qwen-plus',
      'qwen-max',
      'qwen-long',
      'qwen-vl-max',
      'qwen-coder-plus',
    ];
  }

  getProviderName() {
    return 'Qwen (Alibaba)';
  }
}
