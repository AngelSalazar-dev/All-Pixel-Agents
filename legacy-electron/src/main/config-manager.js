import { app } from 'electron';
import path from 'path';
import fs from 'fs/promises';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';

export class ConfigManager {
  constructor() {
    this.configPath = path.join(app.getPath('userData'), 'config.json');
    this.db = new Low(new JSONFile(this.configPath), this.getDefaultConfig());
  }

  getDefaultConfig() {
    return {
      providers: {
        openai: {
          enabled: true,
          apiKey: '',
          defaultModel: 'gpt-4',
        },
        claude: {
          enabled: true,
          apiKey: '',
          defaultModel: 'claude-3-sonnet-20240229',
        },
        qwen: {
          enabled: true,
          apiKey: '',
          baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
          defaultModel: 'qwen-turbo',
        },
      },
      workspace: {
        path: './workspace',
        autoSaveInterval: 30000,
        maxAgents: 50,
      },
      ui: {
        theme: 'dark',
        pixelSize: 4,
        gridSize: 50,
        defaultZoom: 1,
      },
    };
  }

  async loadConfig() {
    try {
      await this.db.read();
      if (this.db.data === null) {
        this.db.data = this.getDefaultConfig();
        await this.db.write();
      }
      return this.db.data;
    } catch (error) {
      console.error('Failed to load config:', error);
      this.db.data = this.getDefaultConfig();
      await this.db.write();
      return this.db.data;
    }
  }

  async saveConfig(config) {
    try {
      this.db.data = config;
      await this.db.write();
    } catch (error) {
      console.error('Failed to save config:', error);
      throw error;
    }
  }

  async getProviderConfig(provider) {
    const config = await this.loadConfig();
    return config.providers?.[provider] || null;
  }

  async updateProviderConfig(provider, providerConfig) {
    const config = await this.loadConfig();
    if (!config.providers) {
      config.providers = {};
    }
    config.providers[provider] = { ...config.providers[provider], ...providerConfig };
    await this.saveConfig(config);
  }

  async getApiKey(provider) {
    const config = await this.getProviderConfig(provider);
    return config?.apiKey || '';
  }

  async validateConfig(config) {
    const errors = [];

    if (config.providers) {
      for (const [provider, providerConfig] of Object.entries(config.providers)) {
        if (providerConfig.enabled && !providerConfig.apiKey) {
          errors.push(`Provider ${provider} is enabled but has no API key`);
        }
      }
    }

    if (config.workspace) {
      if (config.workspace.maxAgents < 1 || config.workspace.maxAgents > 100) {
        errors.push('maxAgents must be between 1 and 100');
      }
    }

    return errors;
  }
}
