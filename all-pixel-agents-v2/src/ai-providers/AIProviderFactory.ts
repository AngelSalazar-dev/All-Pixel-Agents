/**
 * AI Provider Factory
 * Creates AI provider instances based on configuration
 */

import { BaseAIProvider } from './BaseAIProvider';
import { OpenAIProvider } from './OpenAIProvider';
import { ClaudeProvider } from './ClaudeProvider';
import { QwenProvider } from './QwenProvider';
import { GeminiProvider } from './GeminiProvider';
import { AIProviderConfig } from '../types';

interface ProviderInfo {
  class: new (config: AIProviderConfig) => BaseAIProvider;
  name: string;
  defaultModel: string;
  color: string;
}

export class AIProviderFactory {
  static providers: Record<string, ProviderInfo> = {
    openai: {
      class: OpenAIProvider,
      name: 'OpenAI',
      defaultModel: 'gpt-4',
      color: '#4fb3e6',
    },
    claude: {
      class: ClaudeProvider,
      name: 'Claude (Anthropic)',
      defaultModel: 'claude-3-sonnet-20240229',
      color: '#a855f7',
    },
    qwen: {
      class: QwenProvider,
      name: 'Qwen (Alibaba)',
      defaultModel: 'qwen-turbo',
      color: '#fb923c',
    },
    gemini: {
      class: GeminiProvider,
      name: 'Google Gemini',
      defaultModel: 'gemini-2.0-flash',
      color: '#4ade80',
    },
  };

  /**
   * Create an AI provider instance
   */
  static create(providerType: string, config: AIProviderConfig): BaseAIProvider {
    const providerInfo = this.providers[providerType];
    
    if (!providerInfo) {
      throw new Error(`Unknown provider type: ${providerType}. Available: ${Object.keys(this.providers).join(', ')}`);
    }

    const model = config.model || providerInfo.defaultModel;
    
    return new providerInfo.class({
      ...config,
      model,
    });
  }

  /**
   * Get available provider types
   */
  static getAvailableProviders(): string[] {
    return Object.keys(this.providers);
  }

  /**
   * Get provider info
   */
  static getProviderInfo(providerType: string): ProviderInfo | undefined {
    return this.providers[providerType];
  }

  /**
   * Get provider color by type
   */
  static getProviderColor(providerType: string): string {
    return this.providers[providerType]?.color || '#888888';
  }

  /**
   * Register a custom provider
   */
  static registerProvider(type: string, providerInfo: ProviderInfo): void {
    this.providers[type] = providerInfo;
  }
}
