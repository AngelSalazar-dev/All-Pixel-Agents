# All Pixel Agents - Multi-AI Office 🎮

A VS Code extension that visualizes **multiple AI agents** from **different providers** as animated pixel-art characters in a virtual office. Support for **OpenAI**, **Claude**, **Qwen**, **Gemini**, and more!

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![VS Code](https://img.shields.io/badge/vscode-≥1.85.0-blue)

## ✨ Features

### Multi-AI Provider Support 🤖
- **OpenAI** - GPT-4, GPT-4o, o1, o3
- **Claude (Anthropic)** - Opus, Sonnet, Haiku
- **Qwen (Alibaba)** - Turbo, Plus, Max
- **Google Gemini** - 1.5 Pro, 2.0 Flash
- **Custom OpenAI-compatible** APIs

### Interactive Office 🏢
- **Pixel Art Agents** - Unique sprites per provider with color coding
- **Real-time Animations** - Agents show different states (idle, working, thinking)
- **Chat Interface** - Direct conversation with each agent
- **Visual Feedback** - See agent status at a glance
- **Camera Controls** - Pan and zoom the office view

### Agent Management 📋
- Create multiple agents with different providers
- Mix and match AI providers in one office
- Persistent storage across VS Code sessions
- Remove agents you no longer need
- Right-click context menu for quick actions

## 🚀 Getting Started

### Installation

1. **From VS Code Marketplace** (Coming Soon):
   - Open VS Code
   - Press `Ctrl+P` / `Cmd+P`
   - Type `ext install all-pixel-agents`

2. **From Source**:
   ```bash
   git clone https://github.com/AngelSalazar-dev/All-Pixel-Agents.git
   cd All-Pixel-Agents/all-pixel-agents-v2
   npm install
   npm run build
   ```

### Setup

1. **Get API Keys**:
   - **OpenAI**: https://platform.openai.com/api-keys
   - **Claude**: https://console.anthropic.com/
   - **Qwen**: https://dashscope.console.aliyun.com/
   - **Gemini**: https://aistudio.google.com/

2. **Configure in VS Code Settings** (`Ctrl+,`):
   ```json
   {
     "allPixelAgents.openaiApiKey": "your-openai-key",
     "allPixelAgents.claudeApiKey": "your-claude-key",
     "allPixelAgents.qwenApiKey": "your-qwen-key",
     "allPixelAgents.geminiApiKey": "your-gemini-key"
   }
   ```

## 📖 Usage

### Commands

Open Command Palette (`Ctrl+Shift+P`):

- **All Pixel Agents: Open Office** - Open the office view
- **All Pixel Agents: Add Agent** - Create a new AI agent
- **All Pixel Agents: Remove Agent** - Remove an agent
- **All Pixel Agents: List Agents** - View all active agents

### Creating Your First Agent

1. Run **All Pixel Agents: Open Office**
2. Click the **"+ Add Agent"** button
3. Fill in:
   - **Agent Name**: Give it a name
   - **Provider**: Choose from OpenAI, Claude, Qwen, or Gemini
   - **API Key**: Enter your API key
   - **Model**: Specify the model (e.g., gpt-4, claude-3-sonnet-20240229)
   - **Runtime Type**: Direct API (for chat)
4. Click **Create Agent**

Your pixel art agent will appear in the office!

### Interacting with Agents

- **Click** on an agent to open the chat panel
- **Right-click** on an agent to remove it
- **Type messages** in the chat panel to interact
- Watch the agent animate based on its state!

## 🎨 Provider Colors

Each provider has a unique color for easy identification:

| Provider | Color | Hex Code |
|----------|-------|----------|
| OpenAI | 🔵 Blue | `#4fb3e6` |
| Claude | 🟣 Purple | `#a855f7` |
| Qwen | 🟠 Orange | `#fb923c` |
| Gemini | 🟢 Green | `#4ade80` |

## 🏗️ Architecture

### Project Structure

```
all-pixel-agents-v2/
├── src/
│   ├── extension.ts                # Main entry point
│   ├── OfficePanel.ts              # Webview panel
│   ├── AgentManager.ts             # Agent lifecycle
│   ├── types.ts                    # TypeScript types
│   ├── ai-providers/               # AI provider implementations
│   │   ├── BaseAIProvider.ts       # Abstract interface
│   │   ├── AIProviderFactory.ts    # Factory pattern
│   │   ├── OpenAIProvider.ts       # OpenAI
│   │   ├── ClaudeProvider.ts       # Claude
│   │   ├── QwenProvider.ts         # Qwen
│   │   └── GeminiProvider.ts       # Gemini
│   └── runtime/                    # Runtime adapters (future)
│       └── RuntimeAdapter.ts       # Interface
├── package.json                    # Extension manifest
├── tsconfig.json                   # TypeScript config
└── README.md                       # This file
```

### Adding New AI Providers

The factory pattern makes it easy to add new providers:

1. Create a new provider class extending `BaseAIProvider`
2. Register it in `AIProviderFactory.providers`
3. Done!

Example:
```typescript
// src/ai-providers/MyProvider.ts
export class MyProvider extends BaseAIProvider {
  async sendMessage(message: string, history?: Message[]): Promise<AIResponse> {
    // Your implementation
  }
  
  getAvailableModels(): string[] {
    return ['model-1', 'model-2'];
  }
  
  getProviderName(): string {
    return 'My Provider';
  }
}

// Register in AIProviderFactory.ts
static providers: Record<string, ProviderInfo> = {
  // ... existing providers
  myprovider: {
    class: MyProvider,
    name: 'My Provider',
    defaultModel: 'model-1',
    color: '#ff0000',
  },
};
```

## 🔧 Development

### Building from Source

```bash
# Install dependencies
npm install

# Build extension
npm run build

# Watch mode (auto-rebuild on changes)
npm run watch

# Package as .vsix file
npm run package
```

### Running in Development

1. Open the project in VS Code
2. Press `F5` to launch Extension Development Host
3. A new VS Code window will open with your extension loaded
4. Use the commands to interact

## 📝 Configuration

Full configuration options in VS Code Settings:

```json
{
  "allPixelAgents.openaiApiKey": "",
  "allPixelAgents.claudeApiKey": "",
  "allPixelAgents.qwenApiKey": "",
  "allPixelAgents.geminiApiKey": "",
  "allPixelAgents.defaultProvider": "openai",
  "allPixelAgents.defaultModel": "gpt-4",
  "allPixelAgents.maxAgents": 10,
  "allPixelAgents.enableSounds": true,
  "allPixelAgents.enableAnimations": true
}
```

## 🎯 Roadmap

### Phase 1: Core (Current ✅)
- [x] Multi-AI provider support
- [x] Basic pixel art rendering
- [x] Chat interface
- [x] Agent management
- [x] Provider factory pattern

### Phase 2: Enhanced Rendering
- [ ] Canvas 2D game engine
- [ ] BFS pathfinding
- [ ] Character state machine
- [ ] Smooth animations
- [ ] Multiple sprite sets per provider

### Phase 3: Runtime Integration
- [ ] OpenCode runtime adapter
- [ ] JSONL log parser
- [ ] Terminal integration
- [ ] Real-time event streaming

### Phase 4: Office Editor
- [ ] Layout editor UI
- [ ] Floor/wall painting
- [ ] Furniture placement
- [ ] Import/export layouts
- [ ] Custom asset support

### Phase 5: Polish
- [ ] Sound notifications
- [ ] More pixel art styles
- [ ] Custom themes
- [ ] Performance optimizations
- [ ] Cross-platform testing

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
- Inspired by [pixel-agents](https://github.com/pablodelucca/pixel-agents)
- Built with VS Code Extension API
- Pixel art inspired by retro games

## 📧 Support

For issues, questions, or feature requests, please [open an issue](https://github.com/AngelSalazar-dev/All-Pixel-Agents/issues).

---

**Happy coding with your multi-AI pixel art office! 🎮🤖**
