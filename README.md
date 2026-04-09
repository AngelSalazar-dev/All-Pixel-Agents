# All Pixel Agents - VS Code Extension 🎮

A VS Code extension that visualizes multiple AI agents as animated pixel-art characters in a virtual office. Support for **Qwen**, **Claude (Anthropic)**, **OpenAI**, and more!

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![VS Code](https://img.shields.io/badge/vscode-≥1.85.0-blue)

## ✨ Features

### Multi-AI Provider Support
- **OpenAI** - GPT-4, GPT-3.5, GPT-4o, GPT-4o-mini
- **Claude (Anthropic)** - Claude 3 Opus, Sonnet, Haiku
- **Qwen (Alibaba)** - Qwen Turbo, Plus, Max
- Easy to add more providers!

### Interactive Office View
- **Pixel Art Agents** - Unique sprites for each provider
- **Real-time Animations** - Agents show different states (idle, working, error)
- **Chat Interface** - Direct conversation panel
- **Visual Feedback** - See agent status at a glance

### Agent Management
- Create multiple agents with different providers
- Persistent storage across VS Code sessions
- Remove agents you no longer need
- List all active agents

## 🚀 Getting Started

### Installation

#### From VS Code Marketplace
1. Open VS Code
2. Press `Ctrl+P` / `Cmd+P`
3. Type `ext install all-pixel-agents`

#### Manual Installation
1. Download the `.vsix` file from releases
2. Open VS Code
3. Go to Extensions (`Ctrl+Shift+X`)
4. Click the `...` menu and select "Install from VSIX..."
5. Select the downloaded file

### Setup

1. **Configure API Keys** in VS Code Settings:
   - Open Settings (`Ctrl+,`)
   - Search for "All Pixel Agents"
   - Add your API keys for the providers you want to use

2. **Get API Keys**:
   - **OpenAI**: https://platform.openai.com/api-keys
   - **Claude**: https://console.anthropic.com/
   - **Qwen**: https://dashscope.console.aliyun.com/

## 📖 Usage

### Commands

Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) and search for:

- **All Pixel Agents: Open Office** - Open the office view
- **All Pixel Agents: Add Agent** - Create a new AI agent
- **All Pixel Agents: Remove Agent** - Remove an existing agent
- **All Pixel Agents: List Agents** - View all active agents

### Creating Your First Agent

1. Run **All Pixel Agents: Open Office**
2. Click the **"+ Add Agent"** button
3. Fill in:
   - Agent Name
   - AI Provider (OpenAI, Claude, or Qwen)
   - API Key
   - Model name
4. Click **Create Agent**

Your pixel art agent will appear in the office!

### Interacting with Agents

- **Click** on an agent to open the chat panel
- **Right-click** on an agent to remove it
- **Type messages** in the chat panel to interact with the agent
- Watch the agent animate based on its state!

### Configuration

Open VS Code Settings and configure:

```json
{
  "allPixelAgents.openaiApiKey": "your-openai-key",
  "allPixelAgents.claudeApiKey": "your-claude-key",
  "allPixelAgents.qwenApiKey": "your-qwen-key",
  "allPixelAgents.defaultProvider": "openai",
  "allPixelAgents.defaultModel": "gpt-4",
  "allPixelAgents.maxAgents": 10
}
```

## 🏗️ Development

### Building from Source

1. Clone the repository:
```bash
git clone https://github.com/AngelSalazar-dev/All-Pixel-Agents.git
cd All-Pixel-Agents/vscode-extension
```

2. Install dependencies:
```bash
npm install
```

3. Compile the extension:
```bash
npm run compile
```

4. Run in development mode:
   - Press `F5` in VS Code to open a new window with the extension loaded

5. Package the extension:
```bash
npm run package
```

### Project Structure

```
vscode-extension/
├── src/
│   ├── extension.ts           # Main extension entry point
│   ├── office-panel.ts        # Webview panel for office
│   ├── agent-manager.ts       # Agent lifecycle manager
│   └── ai-providers/          # AI provider implementations
│       ├── base.ts            # Base provider interface
│       ├── factory.ts         # Provider factory
│       ├── openai.ts          # OpenAI provider
│       ├── claude.ts          # Claude provider
│       └── qwen.ts            # Qwen provider
├── package.json               # Extension manifest
└── tsconfig.json             # TypeScript configuration
```

### Adding New AI Providers

1. Create a new provider class extending `BaseAIProvider`:

```typescript
import { BaseAIProvider, AIProviderConfig } from './base';

export class MyProvider extends BaseAIProvider {
  constructor(config: AIProviderConfig) {
    super(config);
    // Initialize your client
  }

  async sendMessage(message: string, history: any[] = []) {
    // Implement your provider logic
    return {
      content: 'response',
      provider: 'myprovider',
      model: this.config.model,
    };
  }

  getAvailableModels(): string[] {
    return ['model-1', 'model-2'];
  }

  getProviderName(): string {
    return 'My Provider';
  }
}
```

2. Register it in the factory:

```typescript
// src/ai-providers/factory.ts
static providers: Record<string, ProviderInfo> = {
  // ... existing providers
  myprovider: {
    class: MyProvider,
    name: 'My Provider',
    defaultModel: 'model-1',
  },
};
```

## 🎨 Pixel Art Sprites

Each provider has unique colors:
- **OpenAI**: Blue (#4fb3e6)
- **Claude**: Purple (#a855f7)
- **Qwen**: Orange (#fb923c)

States:
- **Idle**: Normal position
- **Working**: Bouncing animation with typing indicator
- **Error**: Visual feedback

## 📝 Roadmap

- [ ] Streaming responses
- [ ] Custom pixel art editor
- [ ] Agent collaboration features
- [ ] More AI providers (Gemini, Mistral, etc.)
- [ ] Workspace persistence
- [ ] Agent memory/context

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Inspired by [open-pixel-agents](https://github.com/inkbottle/open-pixel-agents)
- Built with VS Code Extension API
- Pixel art inspired by retro games

## 📧 Support

For issues, questions, or feature requests, please [open an issue](https://github.com/AngelSalazar-dev/All-Pixel-Agents/issues).

---

**Happy coding with your pixel AI agents! 🎮🤖**
