/**
 * OpenAI Provider Implementation
 */

import { BaseAIProvider } from './BaseAIProvider';
import { AIProviderConfig, Message, AIResponse } from '../types';
import OpenAI from 'openai';

export class OpenAIProvider extends BaseAIProvider {
  private client: OpenAI;

  constructor(config: AIProviderConfig) {
    super(config);
    this.client = new OpenAI({
      apiKey: config.apiKey,
    });
  }

  async sendMessage(message: string, history: Message[] = []): Promise<AIResponse> {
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

      const response: AIResponse = {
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

  async *streamMessage(message: string, history: Message[] = []): AsyncGenerator<AIResponse> {
    try {
      this.onEvent({ type: 'thinking', provider: 'openai' });

      const messages = [
        ...history,
        { role: 'user' as const, content: message }
      ];

      const stream = await this.client.chat.completions.create({
        model: this.config.model,
        messages: messages,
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
          model: this.config.model,
        };
      }

      this.onEvent({ type: 'stream-done', provider: 'openai', content: fullContent });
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
      'o1',
      'o1-mini',
      'o3-mini',
    ];
  }

  getProviderName(): string {
    return 'OpenAI';
  }
}
