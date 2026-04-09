import { BaseAIProvider, AIProviderConfig } from './base';
import { OpenAIProvider } from './openai';
import { ClaudeProvider } from './claude';
import { QwenProvider } from './qwen';

interface ProviderInfo {
  class: new (config: AIProviderConfig) => BaseAIProvider;
  name: string;
  defaultModel: string;
}

export class AIProviderFactory {
  static providers: Record<string, ProviderInfo> = {
    openai: {
      class: OpenAIProvider,
      name: 'OpenAI',
      defaultModel: 'gpt-4',
    },
    claude: {
      class: ClaudeProvider,
      name: 'Claude (Anthropic)',
      defaultModel: 'claude-3-sonnet-20240229',
    },
    qwen: {
      class: QwenProvider,
      name: 'Qwen (Alibaba)',
      defaultModel: 'qwen-turbo',
    },
  };

  static create(providerType: string, config: AIProviderConfig): BaseAIProvider {
    const providerInfo = this.providers[providerType];
    
    if (!providerInfo) {
      throw new Error(`Unknown provider type: ${providerType}`);
    }

    const model = config.model || providerInfo.defaultModel;
    
    return new providerInfo.class({
      ...config,
      model,
    });
  }

  static getAvailableProviders(): string[] {
    return Object.keys(this.providers);
  }

  static getProviderInfo(providerType: string): ProviderInfo | undefined {
    return this.providers[providerType];
  }
}
