import { BaseAIProvider } from './base.js';
import Anthropic from '@anthropic-ai/sdk';

export class ClaudeProvider extends BaseAIProvider {
  client: Anthropic;
  model: string;

  constructor(config: any) {
    super(config);
    this.client = new Anthropic({
      apiKey: config.apiKey,
    });
    this.model = config.model || 'claude-3-sonnet-20240229';
  }

  async sendMessage(message: string, history: any[] = []): Promise<any> {
    try {
      this.onEvent({ type: 'thinking', provider: 'claude' });

      // Convert history to Claude's format
      const systemPrompt = history
        .filter(msg => msg.role === 'system')
        .map(msg => msg.content)
        .join('\n');

      const messages = history
        .filter(msg => msg.role === 'user' || msg.role === 'assistant')
        .map(msg => ({
          role: (msg.role === 'assistant' ? 'assistant' : 'user') as 'assistant' | 'user',
          content: msg.content,
        }));

      messages.push({ role: 'user', content: message });

      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 4096,
        system: systemPrompt || undefined,
        messages: messages,
      });

      const content = response.content
        .filter(block => block.type === 'text')
        .map(block => block.text)
        .join('\n');

      const result = {
        content,
        provider: 'claude',
        model: this.model,
        usage: response.usage,
      };

      this.onEvent({ type: 'response', provider: 'claude', response: result });
      return result;
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'claude', error: error.message });
      throw error;
    }
  }

  async *streamMessage(message: string, history: any[] = []): AsyncGenerator<any> {
    try {
      this.onEvent({ type: 'thinking', provider: 'claude' });

      const systemPrompt = history
        .filter(msg => msg.role === 'system')
        .map(msg => msg.content)
        .join('\n');

      const messages = history
        .filter(msg => msg.role === 'user' || msg.role === 'assistant')
        .map(msg => ({
          role: (msg.role === 'assistant' ? 'assistant' : 'user') as 'assistant' | 'user',
          content: msg.content,
        }));

      messages.push({ role: 'user', content: message });

      const stream = await this.client.messages.create({
        model: this.model,
        max_tokens: 4096,
        system: systemPrompt || undefined,
        messages: messages,
        stream: true,
      });

      let fullContent = '';
      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta') {
          const delta = chunk.delta as any;
          const content = delta?.text || '';
          fullContent += content;
          
          this.onEvent({ 
            type: 'stream-chunk', 
            provider: 'claude', 
            content,
            fullContent 
          });
          
          yield {
            content,
            fullContent,
            provider: 'claude',
            done: false,
          };
        }
      }

      this.onEvent({ type: 'stream-done', provider: 'claude', content: fullContent });
      yield {
        content: fullContent,
        fullContent,
        provider: 'claude',
        done: true,
      };
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'claude', error: error.message });
      throw error;
    }
  }

  getAvailableModels() {
    return [
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307',
      'claude-3-5-sonnet-20241022',
    ];
  }

  getProviderName() {
    return 'Claude (Anthropic)';
  }
}
