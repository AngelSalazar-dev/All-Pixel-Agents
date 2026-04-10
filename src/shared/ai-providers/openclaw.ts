import { BaseAIProvider } from './base.js';
import { OpenClawClient } from 'openclaw-client';

export class OpenClawProvider extends BaseAIProvider {
  url: string;
  token: string;
  client: any;
  model: string;

  constructor(config: any) {
    super(config);
    this.url = config.baseURL || 'ws://localhost:18789';
    this.token = config.apiKey || ''; // In OpenClaw, apiKey can be used as token
    this.client = new (OpenClawClient as any)({
      url: this.url,
      token: this.token,
    });
    this.model = config.model || 'openclaw-default';
  }

  async sendMessage(message: string, history: any[] = []): Promise<any> {
    try {
      this.onEvent({ type: 'thinking', provider: 'openclaw' });

      // OpenClaw typically uses a streaming approach by default
      const stream = this.client.chat(message, {
        history,
        model: this.model,
      });

      let fullContent = '';
      for await (const chunk of stream) {
        if (chunk.type === 'text') {
          fullContent += chunk.text;
        } else if (chunk.type === 'skill_call') {
          this.onEvent({
            type: 'skill-call',
            provider: 'openclaw',
            skill: chunk.skill,
            input: chunk.input
          });
        } else if (chunk.type === 'skill_result') {
          this.onEvent({
            type: 'skill-result',
            provider: 'openclaw',
            skill: chunk.skill,
            result: chunk.result
          });
        }
      }

      const response = {
        content: fullContent,
        provider: 'openclaw',
        model: this.model,
      };

      this.onEvent({ type: 'response', provider: 'openclaw', response });
      return response;
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'openclaw', error: error.message });
      throw error;
    }
  }

  async *streamMessage(message: string, history: any[] = []): AsyncGenerator<any> {
    try {
      this.onEvent({ type: 'thinking', provider: 'openclaw' });

      const stream = this.client.chat(message, {
        history,
        model: this.model,
      });

      let fullContent = '';
      for await (const chunk of stream) {
        if (chunk.type === 'text') {
          const content = chunk.text;
          fullContent += content;
          
          this.onEvent({ 
            type: 'stream-chunk', 
            provider: 'openclaw', 
            content,
            fullContent 
          });
          
          yield {
            content,
            fullContent,
            provider: 'openclaw',
            done: false,
          };
        } else if (chunk.type === 'skill_call') {
          this.onEvent({
            type: 'skill-call',
            provider: 'openclaw',
            skill: chunk.skill,
            input: chunk.input
          });
        } else if (chunk.type === 'skill_result') {
          this.onEvent({
            type: 'skill-result',
            provider: 'openclaw',
            skill: chunk.skill,
            result: chunk.result
          });
        }
      }

      this.onEvent({ type: 'stream-done', provider: 'openclaw', content: fullContent });
      yield {
        content: fullContent,
        fullContent,
        provider: 'openclaw',
        done: true,
      };
    } catch (error: any) {
      this.onEvent({ type: 'error', provider: 'openclaw', error: error.message });
      throw error;
    }
  }

  getAvailableModels() {
    // OpenClaw usually manages its own models, but we can provide a default
    return ['openclaw-default', 'openclaw-gpt4', 'openclaw-claude3'];
  }

  getProviderName() {
    return 'OpenClaw';
  }

  cleanup() {
    if (this.client && this.client.disconnect) {
      this.client.disconnect();
    }
  }
}
