import { OpenAIProvider } from './openai.js';
import { ClaudeProvider } from './claude.js';
import { QwenProvider } from './qwen.js';
import { GenericOpenAIProvider } from './generic-openai.js';
import { OpenClawProvider } from './openclaw.js';

/**
 * Factory to create AI provider instances
 */
export class AIProviderFactory {
  static providers: Record<string, any> = {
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
    openclaw: {
      class: OpenClawProvider,
      name: 'OpenClaw',
      defaultModel: 'openclaw-default',
    },
  };

  /**
   * Create an AI provider instance
   * @param {string} providerType - The provider type (openai, claude, qwen, etc.)
   * @param {object} config - Configuration for the provider
   * @returns {any}
   */
  static create(providerType: string, config: any): any {
    const providerInfo = this.providers[providerType];
    
    if (!providerInfo) {
      // Try to create a generic OpenAI-compatible provider
      if (config.baseURL) {
        return new GenericOpenAIProvider({
          ...config,
          providerName: config.providerName || providerType,
        });
      }
      
      throw new Error(`Unknown provider type: ${providerType}`);
    }

    const model = config.model || providerInfo.defaultModel;
    
    return new (providerInfo.class as any)({
      ...config,
      model,
    });
  }

  /**
   * Get available provider types
   * @returns {string[]}
   */
  static getAvailableProviders() {
    return Object.keys(this.providers);
  }

  /**
   * Get provider info
   * @param {string} providerType
   * @returns {object}
   */
  static getProviderInfo(providerType: string) {
    return this.providers[providerType];
  }

  /**
   * Register a custom provider
   * @param {string} type - Provider type identifier
   * @param {object} providerInfo - Provider information
   * @param {class} providerInfo.class - Provider class
   * @param {string} providerInfo.name - Display name
   * @param {string} providerInfo.defaultModel - Default model to use
   */
  static registerProvider(type: string, providerInfo: any) {
    this.providers[type] = providerInfo;
  }
}
