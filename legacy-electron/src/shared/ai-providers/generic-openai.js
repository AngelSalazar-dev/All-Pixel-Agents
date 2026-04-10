import { BaseAIProvider } from './base.js';

/**
 * Generic provider for any OpenAI-compatible API
 * Useful for custom deployments, local models, etc.
 */
export class GenericOpenAIProvider extends BaseAIProvider {
  constructor(config) {
    super(config);
    const OpenAI = require('openai').default;
    
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    });
    this.model = config.model;
    this.providerName = config.providerName || 'Custom OpenAI';
  }

  async sendMessage(message, history = []) {
    try {
      this.onEvent({ type: 'thinking', provider: 'generic' });

      const messages = [
        ...history,
        { role: 'user', content: message }
      ];

      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: messages,
      });

      const response = {
        content: completion.choices[0]?.message?.content || '',
        provider: 'generic',
        model: this.model,
        usage: completion.usage,
      };

      this.onEvent({ type: 'response', provider: 'generic', response });
      return response;
    } catch (error) {
      this.onEvent({ type: 'error', provider: 'generic', error: error.message });
      throw error;
    }
  }

  async *streamMessage(message, history = []) {
    try {
      this.onEvent({ type: 'thinking', provider: 'generic' });

      const messages = [
        ...history,
        { role: 'user', content: message }
      ];

      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages: messages,
        stream: true,
      });

      let fullContent = '';
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        fullContent += content;
        
        this.onEvent({ 
          type: 'stream-chunk', 
          provider: 'generic', 
          content,
          fullContent 
        });
        
        yield {
          content,
          fullContent,
          provider: 'generic',
          done: false,
        };
      }

      this.onEvent({ type: 'stream-done', provider: 'generic', content: fullContent });
      yield {
        content: fullContent,
        fullContent,
        provider: 'generic',
        done: true,
      };
    } catch (error) {
      this.onEvent({ type: 'error', provider: 'generic', error: error.message });
      throw error;
    }
  }

  getAvailableModels() {
    return [this.model];
  }

  getProviderName() {
    return this.providerName;
  }
}
