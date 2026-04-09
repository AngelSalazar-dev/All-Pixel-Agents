import { BaseAIProvider, AIProviderConfig } from './base';
import Anthropic from '@anthropic-ai/sdk';

export class ClaudeProvider extends BaseAIProvider {
  private client: Anthropic;

  constructor(config: AIProviderConfig) {
    super(config);
    this.client = new Anthropic({
      apiKey: config.apiKey,
    });
  }

  async sendMessage(message: string, history: any[] = []) {
    try {
      this.onEvent({ type: 'thinking', provider: 'claude' });

      const systemPrompt = history
        .filter(msg => msg.role === 'system')
        .map(msg => msg.content)
        .join('\n');

      const messages = history
        .filter(msg => msg.role === 'user' || msg.role === 'assistant')
        .map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' as const : 'user' as const,
          content: msg.content,
        }));

      messages.push({ role: 'user' as const, content: message });

      const response = await this.client.messages.create({
        model: this.config.model,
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
        model: this.config.model,
        usage: response.usage,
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
