#!/usr/bin/env node

/**
 * Initialization script for All Pixel Agents
 * Helps users set up their environment quickly
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

async function main() {
  console.log('🎮 All Pixel Agents - Setup Wizard');
  console.log('==================================\n');

  const configPath = path.join(process.cwd(), 'config.json');
  
  if (fs.existsSync(configPath)) {
    console.log('⚠️  Configuration file already exists.');
    const overwrite = await askQuestion('Do you want to overwrite it? (y/N): ');
    if (overwrite.toLowerCase() !== 'y') {
      console.log('Skipping configuration.');
      rl.close();
      return;
    }
  }

  console.log('Let\'s set up your AI providers.\n');
  console.log('You\'ll need API keys from the providers you want to use.');
  console.log('You can skip any provider and add it later.\n');

  const config = {
    providers: {},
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

  // OpenAI
  console.log('--- OpenAI (GPT-4, GPT-3.5) ---');
  console.log('Get your API key at: https://platform.openai.com/api-keys\n');
  const openaiKey = await askQuestion('Enter your OpenAI API key (or press Enter to skip): ');
  if (openaiKey.trim()) {
    config.providers.openai = {
      enabled: true,
      apiKey: openaiKey.trim(),
      defaultModel: 'gpt-4',
    };
    console.log('✓ OpenAI configured\n');
  } else {
    config.providers.openai = { enabled: false };
    console.log('⊘ OpenAI skipped\n');
  }

  // Anthropic
  console.log('--- Anthropic (Claude) ---');
  console.log('Get your API key at: https://console.anthropic.com/\n');
  const claudeKey = await askQuestion('Enter your Anthropic API key (or press Enter to skip): ');
  if (claudeKey.trim()) {
    config.providers.claude = {
      enabled: true,
      apiKey: claudeKey.trim(),
      defaultModel: 'claude-3-sonnet-20240229',
    };
    console.log('✓ Claude configured\n');
  } else {
    config.providers.claude = { enabled: false };
    console.log('⊘ Claude skipped\n');
  }

  // Qwen
  console.log('--- Qwen (Alibaba) ---');
  console.log('Get your API key at: https://dashscope.console.aliyun.com/\n');
  const qwenKey = await askQuestion('Enter your Qwen API key (or press Enter to skip): ');
  if (qwenKey.trim()) {
    config.providers.qwen = {
      enabled: true,
      apiKey: qwenKey.trim(),
      baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      defaultModel: 'qwen-turbo',
    };
    console.log('✓ Qwen configured\n');
  } else {
    config.providers.qwen = { enabled: false };
    console.log('⊘ Qwen skipped\n');
  }

  // Save config
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log('==================================');
  console.log('✓ Configuration saved to config.json\n');

  console.log('Next steps:');
  console.log('1. Run: npm install');
  console.log('2. Run: npm run dev');
  console.log('3. Click "Add Agent" in the app to start creating agents!\n');

  rl.close();
}

main().catch(console.error);
