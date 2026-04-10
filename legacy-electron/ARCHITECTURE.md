# Architecture Documentation 🏗️

## Overview

All Pixel Agents is an Electron-based application that visualizes multiple AI agents as animated pixel art characters in a virtual office space. The application supports multiple AI providers (OpenAI, Claude, Qwen, and custom providers) through an extensible architecture.

## Core Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Electron Application                     │
├──────────────────────┬──────────────────────────────────────┤
│   Main Process       │   Renderer Process (Webview)         │
│   (Node.js)          │   (React + Vite)                     │
│                      │                                      │
│  ┌────────────────┐  │  ┌────────────────────────────┐     │
│  │ Agent Manager  │◄─┼──┤ UI Components              │     │
│  └────────────────┘  │  │  - Office                  │     │
│                      │  │  - PixelAgent              │     │
│  ┌────────────────┐  │  │  - ChatPanel               │     │
│  │ Config Manager │◄─┼──┤  - SettingsPanel           │     │
│  └────────────────┘  │  │  - AgentModal              │     │
│                      │  └────────────────────────────┘     │
│  ┌────────────────┐  │              ▲                      │
│  │ AI Providers   │  │              │                      │
│  │  - OpenAI      │  │   ┌─────────┴──────────┐           │
│  │  - Claude      │  │   │  State Management  │           │
│  │  - Qwen        │  │   │  (Zustand)         │           │
│  │  - Generic     │  │   └────────────────────┘           │
│  └────────────────┘  │                                    │
└──────────────────────┴────────────────────────────────────┘
```

## Component Breakdown

### 1. Main Process (Electron)

#### Agent Manager (`src/main/agent-manager.js`)
**Responsibility**: Manages the lifecycle of AI agents

**Key Methods**:
- `createAgent(config)`: Creates a new agent with specified provider
- `removeAgent(agentId)`: Removes an agent and cleans up resources
- `sendMessage(agentId, message)`: Sends a message to an agent
- `listAgents()`: Returns all active agents
- `saveWorkspace()`: Persists workspace state
- `loadWorkspace()`: Restores workspace state

**How it works**:
1. Creates AI provider instances via Factory pattern
2. Manages agent state in memory (Map)
3. Persists state to disk using lowdb
4. Emits events to renderer via IPC

#### Config Manager (`src/main/config-manager.js`)
**Responsibility**: Handles application configuration

**Key Methods**:
- `loadConfig()`: Loads configuration from disk
- `saveConfig(config)`: Saves configuration
- `getProviderConfig(provider)`: Gets specific provider config
- `validateConfig(config)`: Validates configuration

### 2. Renderer Process (React)

#### Components

**Office (`components/Office.jsx`)**
- Renders the virtual office space
- Handles camera controls (pan, zoom)
- Manages agent positioning
- Grid-based layout system

**PixelAgent (`components/PixelAgent.jsx`)**
- Renders pixel art sprites using Canvas
- Animates based on agent state
- Shows provider-specific colors
- Displays name and status

**ChatPanel (`components/ChatPanel.jsx`)**
- Direct conversation interface
- Message history display
- Real-time response streaming
- Error handling

**AgentModal (`components/AgentModal.jsx`)**
- Agent creation form
- Provider selection
- Configuration input
- Validation

**SettingsPanel (`components/SettingsPanel.jsx`)**
- Agent management interface
- Configuration display
- Provider information

#### State Management

**Agent Store (`store/agent-store.js`)**
Using Zustand for state management:

```javascript
{
  agents: [],           // List of agents
  workspace: null,      // Workspace configuration
  selected_agent: null, // Currently selected agent
  
  // Actions
  init(),              // Initialize store
  loadAgents(),        // Load agents from main process
  addAgent(config),    // Create new agent
  removeAgent(id),     // Remove agent
  sendMessage(id, msg),// Send message to agent
  updateAgentState(),  // Update agent state
  updateAgentPosition(),// Update agent position
  selectAgent(id),     // Select an agent
  saveWorkspace(),     // Save workspace
}
```

### 3. AI Provider System

#### Base Provider (`src/shared/ai-providers/base.js`)
Abstract class defining the provider interface:

```javascript
class BaseAIProvider {
  async sendMessage(message, history)
  async *streamMessage(message, history)
  getAvailableModels()
  cleanup()
  getProviderName()
}
```

#### Provider Implementations

**OpenAI Provider** (`openai.js`)
- Uses official OpenAI SDK
- Supports GPT models
- Streaming support
- Usage tracking

**Claude Provider** (`claude.js`)
- Uses Anthropic SDK
- Supports Claude 3 models
- System prompt handling
- Streaming support

**Qwen Provider** (`qwen.js`)
- Uses OpenAI-compatible API
- Connects to DashScope
- Supports Qwen models
- Customizable base URL

**Generic OpenAI Provider** (`generic-openai.js`)
- For any OpenAI-compatible API
- Custom base URL support
- Flexible model selection

#### Factory Pattern (`factory.js`)

Creates provider instances:

```javascript
AIProviderFactory.create(providerType, config)
```

**Features**:
- Centralized provider creation
- Default model management
- Custom provider registration
- Fallback to generic provider

## Data Flow

### Creating an Agent

```
User Action (UI)
    ↓
AgentModal submits form
    ↓
Agent Store: addAgent(config)
    ↓
IPC: create-agent → Main Process
    ↓
Agent Manager: createAgent(config)
    ↓
Factory: create(providerType, config)
    ↓
Provider instance created
    ↓
Agent stored in Map
    ↓
Agent saved to DB
    ↓
Event emitted to renderer
    ↓
UI updates with new agent
```

### Sending a Message

```
User types in ChatPanel
    ↓
ChatPanel: handleSend()
    ↓
Agent Store: sendMessage(agentId, message)
    ↓
IPC: send-message → Main Process
    ↓
Agent Manager: sendMessage()
    ↓
Provider: sendMessage()
    ↓
AI API request
    ↓
Response received
    ↓
Event emitted to renderer
    ↓
ChatPanel displays response
```

## Event System

### Event Types

**Agent Events**:
- `agent-created`: New agent created
- `agent-removed`: Agent removed
- `state-change`: Agent state changed
- `agent-error`: Error occurred

**Provider Events**:
- `thinking`: Processing request
- `response`: Response received
- `stream-chunk`: Stream data chunk
- `stream-done`: Streaming complete
- `error`: Provider error

### Event Flow

```
Main Process
    ↓
agentManager.emitAgentEvent(agentId, event)
    ↓
mainWindow.webContents.send('agent-event', data)
    ↓
IPC Bridge
    ↓
window.electronAPI.onAgentEvent(callback)
    ↓
React components respond to events
```

## File Organization

```
all-pixel-agents/
├── src/
│   ├── main/                      # Electron main process
│   │   ├── index.js              # Entry point, IPC handlers
│   │   ├── preload.js            # Context bridge
│   │   ├── agent-manager.js      # Agent lifecycle
│   │   └── config-manager.js     # Configuration
│   │
│   ├── renderer/                  # React frontend
│   │   ├── App.jsx               # Root component
│   │   ├── main.jsx              # React entry point
│   │   ├── index.html            # HTML template
│   │   ├── components/           # React components
│   │   │   ├── Office.jsx
│   │   │   ├── PixelAgent.jsx
│   │   │   ├── ChatPanel.jsx
│   │   │   ├── AgentModal.jsx
│   │   │   ├── SettingsPanel.jsx
│   │   │   └── UIControls.jsx
│   │   ├── store/                # State management
│   │   │   └── agent-store.js
│   │   ├── styles/               # CSS
│   │   │   ├── global.css
│   │   │   └── components.css
│   │   └── utils/                # Utilities
│   │       └── sprites.js
│   │
│   └── shared/                    # Shared code
│       └── ai-providers/         # AI providers
│           ├── base.js           # Abstract base
│           ├── factory.js        # Factory
│           ├── openai.js         # OpenAI
│           ├── claude.js         # Claude
│           ├── qwen.js           # Qwen
│           └── generic-openai.js # Generic
│
├── scripts/
│   └── init.js                   # Setup wizard
│
├── config.example.json           # Config template
├── package.json                  # Dependencies
├── vite.config.js               # Vite config
└── tsconfig.json                # TypeScript config
```

## Extensibility

### Adding a New AI Provider

1. **Create Provider Class**

```javascript
// src/shared/ai-providers/my-provider.js
import { BaseAIProvider } from './base.js';

export class MyProvider extends BaseAIProvider {
  constructor(config) {
    super(config);
    this.client = /* initialize client */;
    this.model = config.model || 'default-model';
  }

  async sendMessage(message, history = []) {
    this.onEvent({ type: 'thinking', provider: 'myprovider' });
    
    // Make API request
    const response = await this.client.create({
      model: this.model,
      messages: [...history, { role: 'user', content: message }],
    });

    const result = {
      content: response.text,
      provider: 'myprovider',
      model: this.model,
    };

    this.onEvent({ type: 'response', provider: 'myprovider', response: result });
    return result;
  }

  async *streamMessage(message, history = []) {
    // Implement streaming
  }

  getAvailableModels() {
    return ['model-1', 'model-2'];
  }

  getProviderName() {
    return 'My Provider';
  }
}
```

2. **Register in Factory**

```javascript
// src/shared/ai-providers/factory.js
import { MyProvider } from './my-provider.js';

static providers = {
  // ... existing providers
  myprovider: {
    class: MyProvider,
    name: 'My Provider',
    defaultModel: 'model-1',
  },
};
```

3. **Add Pixel Art Sprite** (optional)

```javascript
// src/renderer/utils/sprites.js
export const PROVIDER_SPRITES = {
  // ... existing sprites
  myprovider: {
    idle: [/* 16x16 grid */],
    working: [/* 16x16 grid */],
    thinking: [/* 16x16 grid */],
  },
};
```

## Performance Considerations

- **Agent Limit**: Configurable (default 50) to prevent overload
- **Lazy Loading**: Components loaded on demand
- **Event Debouncing**: Rapid state changes throttled
- **Memory Management**: Providers cleaned up on removal

## Security

- **API Keys**: Stored in config file (not committed to git)
- **Context Isolation**: Electron security enabled
- **Input Validation**: All inputs sanitized
- **IPC Validation**: Messages validated before processing

## Testing Strategy

Recommended tests:
1. Unit tests for provider implementations
2. Integration tests for IPC communication
3. Component tests for React components
4. E2E tests for critical user flows

---

This architecture enables easy extension, maintains separation of concerns, and provides a clean developer experience while delivering a visually appealing user interface.
