# All Pixel Agents 🎮

A multi-AI agent pixel art visualization application. Run AI agents from different providers (OpenAI, Claude, Qwen, and more) as animated pixel art characters in a virtual office space.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

### Multi-AI Provider Support
- **OpenAI** - GPT-4, GPT-3.5, GPT-4o, and more
- **Claude (Anthropic)** - Claude 3 Opus, Sonnet, Haiku
- **Qwen (Alibaba)** - Qwen Turbo, Plus, Max
- **Custom Providers** - Any OpenAI-compatible API endpoint

### Interactive Office
- **Pixel Art Agents** - Each AI provider has unique pixel art sprites
- **Real-time Animations** - Agents show different states (idle, working, thinking)
- **Camera Controls** - Pan and zoom to explore the office
- **Drag & Drop** - Organize your agents in the workspace

### Agent Management
- **Create Multiple Agents** - Mix and match different AI providers
- **Persistent Sessions** - Agents persist across application restarts
- **Chat Interface** - Direct conversation panel for each agent
- **State Tracking** - Visual feedback on agent status

### Developer Friendly
- **Extensible Architecture** - Easy to add new AI providers
- **TypeScript Support** - Type definitions included
- **Clean Code** - Well-organized and documented

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- API keys for your desired AI providers

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd all-pixel-agents
```

2. Install dependencies:
```bash
npm install
```

3. Set up your API keys:
   - Get API keys from OpenAI, Anthropic, Alibaba Cloud, or your custom provider
   - You'll enter these when creating agents in the app

4. Run in development mode:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build
npm start
```

## 📖 Usage

### Creating Your First Agent

1. Click the **"Add Agent"** button
2. Fill in the agent details:
   - **Name**: Give your agent a memorable name
   - **Provider**: Select the AI provider (OpenAI, Claude, Qwen, etc.)
   - **API Key**: Enter your API key
   - **Model**: Choose or specify the model
3. Click **"Create Agent"**

Your pixel art agent will appear in the office!

### Interacting with Agents

- **Click** on an agent to select it
- **Right-click** to open the chat panel
- **Drag** the background to pan the view
- **Scroll** to zoom in/out

### Managing Agents

- **Settings Panel**: View all active agents
- **Delete**: Remove agents you no longer need
- **Multiple Agents**: Run different providers simultaneously

## 🏗️ Architecture

### Project Structure

```
all-pixel-agents/
├── src/
│   ├── main/                    # Electron main process
│   │   ├── index.js            # Main entry point
│   │   ├── preload.js          # Preload script
│   │   └── agent-manager.js    # Agent lifecycle manager
│   ├── renderer/               # React frontend
│   │   ├── components/         # UI components
│   │   ├── store/             # State management (Zustand)
│   │   ├── styles/            # CSS styles
│   │   └── utils/             # Utilities
│   └── shared/                 # Shared code
│       └── ai-providers/      # AI provider implementations
│           ├── base.js        # Base provider interface
│           ├── factory.js     # Provider factory
│           ├── openai.js      # OpenAI provider
│           ├── claude.js      # Claude provider
│           └── qwen.js        # Qwen provider
├── config.example.json        # Configuration template
└── package.json
```

### Adding New AI Providers

The architecture makes it easy to add new providers:

1. Create a new provider class extending `BaseAIProvider`:

```javascript
// src/shared/ai-providers/my-provider.js
import { BaseAIProvider } from './base.js';

export class MyProvider extends BaseAIProvider {
  constructor(config) {
    super(config);
    // Initialize your client
  }

  async sendMessage(message, history = []) {
    // Implement your provider logic
  }

  getAvailableModels() {
    return ['model-1', 'model-2'];
  }

  getProviderName() {
    return 'My Provider';
  }
}
```

2. Register it in the factory:

```javascript
// src/shared/ai-providers/factory.js
import { MyProvider } from './my-provider.js';

// In the providers object:
myprovider: {
  class: MyProvider,
  name: 'My Provider',
  defaultModel: 'model-1',
}
```

## 🎨 Pixel Art Sprites

Each provider has unique pixel art sprites with different colors:
- **OpenAI**: Blue themed
- **Claude**: Purple themed
- **Qwen**: Orange/Yellow themed
- **Default**: Gray themed (for unknown providers)

States:
- **Idle**: Normal standing position
- **Working**: Active processing animation
- **Thinking**: Contemplating state

## 🔧 Configuration

See `config.example.json` for configuration options:

- Provider settings (API keys, models)
- Workspace configuration
- UI customization options

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing code style
- Add comments for complex logic
- Test your changes thoroughly
- Update documentation if needed

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Inspired by [open-pixel-agents](https://github.com/inkbottle/open-pixel-agents)
- Pixel art inspired by retro games
- Built with Electron and React

## 📧 Support

For support, questions, or feature requests, please open an issue in the repository.

---

**Happy Pixel Art AI Agent Building! 🎮🤖**
