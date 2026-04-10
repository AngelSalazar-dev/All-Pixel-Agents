import { BaseAIProvider } from './base.js';
import OpenAI from 'openai';

export class OpenAIProvider extends BaseAIProvider {
  client: OpenAI;
  model: string;

  constructor(config: any) {
    super(config);
    this.client = new OpenAI({
      apiKey: config.apiKey,
    });
    this.model = config.model || 'gpt-4';
  }

  async sendMessage(message: string, history: any[] = []) {
    try {
      this.onEvent({ type: 'thinking', provider: 'openai' });

      const messages: any[] = [
        ...history,
        { role: 'user', content: message }
      ];

      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: messages as any,
      });

      const response = {
        content: completion.choices[0]?.message?.content || '',
        provider: 'openai',
        model: this.model,
        usage: completion.usage,
      };

      this.onEvent({ type: 'response', provider: 'openai', response });
      return response;
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'openai', error: error.message });
      throw error;
    }
  }

  async *streamMessage(message: string, history: any[] = []) {
    try {
      this.onEvent({ type: 'thinking', provider: 'openai' });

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
          provider: 'openai', 
          content,
          fullContent 
        });
        
        yield {
          content,
          fullContent,
          provider: 'openai',
          done: false,
        };
      }

      this.onEvent({ type: 'stream-done', provider: 'openai', content: fullContent });
      yield {
        content: fullContent,
        fullContent,
        provider: 'openai',
        done: true,
      };
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'openai', error: error.message });
      throw error;
    }
  }

  getAvailableModels() {
    return [
      'gpt-4',
      'gpt-4-turbo',
      'gpt-3.5-turbo',
      'gpt-4o',
      'gpt-4o-mini',
    ];
  }

  getProviderName() {
    return 'OpenAI';
  }
}
