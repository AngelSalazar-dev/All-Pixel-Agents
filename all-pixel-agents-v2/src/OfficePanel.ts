import * as vscode from 'vscode';
import { AgentManager } from './AgentManager';
import { AIProviderFactory } from './ai-providers/AIProviderFactory';

export class OfficePanel {
  private panel: vscode.WebviewPanel | undefined;
  private context: vscode.ExtensionContext;
  private agentManager: AgentManager;
  private disposables: vscode.Disposable[] = [];

  constructor(context: vscode.ExtensionContext, agentManager: AgentManager) {
    this.context = context;
    this.agentManager = agentManager;
  }

  async create() {
    this.panel = vscode.window.createWebviewPanel(
      'allPixelAgentsOffice',
      'All Pixel Agents - Office',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.file(this.context.extensionPath)
        ]
      }
    );

    this.panel.webview.html = this.getHtmlContent();

    this.panel.onDidDispose(() => {
      this.panel = undefined;
      this.dispose();
    }, null, this.disposables);

    // Handle messages from webview
    this.panel.webview.onDidReceiveMessage(
      async (message) => {
        switch (message.command) {
          case 'create-agent':
            try {
              const agent = await this.agentManager.createAgent(message.data);
              this.panel?.webview.postMessage({
                command: 'agent-created',
                agent
              });
              vscode.window.showInformationMessage(`Agent "${agent.name}" created!`);
            } catch (error: any) {
              this.panel?.webview.postMessage({
                command: 'agent-error',
                error: error.message
              });
              vscode.window.showErrorMessage(`Failed to create agent: ${error.message}`);
            }
            break;

          case 'remove-agent':
            try {
              await this.agentManager.removeAgent(message.agentId);
              this.panel?.webview.postMessage({
                command: 'agent-removed',
                agentId: message.agentId
              });
            } catch (error: any) {
              vscode.window.showErrorMessage(`Failed to remove agent: ${error.message}`);
            }
            break;

          case 'send-message':
            try {
              const response = await this.agentManager.sendMessage(
                message.agentId,
                message.message
              );
              this.panel?.webview.postMessage({
                command: 'message-response',
                agentId: message.agentId,
                response
              });
            } catch (error: any) {
              this.panel?.webview.postMessage({
                command: 'message-error',
                agentId: message.agentId,
                error: error.message
              });
            }
            break;

          case 'list-agents':
            const agents = this.agentManager.listAgents();
            this.panel?.webview.postMessage({
              command: 'agents-list',
              agents
            });
            break;

          case 'update-agent-position':
            this.agentManager.updateAgentPosition(message.agentId, message.position);
            break;
        }
      },
      undefined,
      this.disposables
    );

    // Send initial agents list
    const agents = this.agentManager.listAgents();
    this.panel.webview.postMessage({
      command: 'agents-list',
      agents
    });
  }

  show() {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.One);
      this.refresh();
    }
  }

  refresh() {
    if (this.panel) {
      const agents = this.agentManager.listAgents();
      this.panel.webview.postMessage({
        command: 'agents-list',
        agents
      });
    }
  }

  dispose() {
    this.disposables.forEach(d => d.dispose());
    this.disposables = [];
  }

  private getHtmlContent(): string {
    return `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>All Pixel Agents - Multi-AI Office</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Courier New', monospace;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
          color: #eee;
          overflow: hidden;
          height: 100vh;
        }
        #app { width: 100vw; height: 100vh; position: relative; }
        
        .ui-controls {
          position: fixed;
          top: 20px;
          right: 20px;
          display: flex;
          gap: 10px;
          z-index: 100;
          background: rgba(22, 33, 62, 0.9);
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #0f3460;
        }
        .btn {
          padding: 10px 20px;
          border: none;
          border-radius: 4px;
          font-family: 'Courier New', monospace;
          font-size: 14px;
          cursor: pointer;
          font-weight: bold;
          transition: all 0.2s;
        }
        .btn-primary { background: #4fb3e6; color: #1a1a2e; }
        .btn-primary:hover { background: #7dd3fc; }
        .btn-secondary { background: #0f3460; color: #eee; }
        .btn-secondary:hover { background: #1e5f8a; }
        
        .modal-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .modal-content {
          background: #16213e;
          border: 2px solid #0f3460;
          border-radius: 8px;
          padding: 24px;
          max-width: 600px;
          width: 90%;
          max-height: 90vh;
          overflow-y: auto;
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 1px solid #0f3460;
        }
        .modal-header h2 { color: #4fb3e6; }
        .btn-close {
          background: transparent;
          border: none;
          color: #eee;
          font-size: 32px;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
        }
        .btn-close:hover { color: #e94560; }
        
        .form-group { margin-bottom: 16px; }
        .form-group label {
          display: block;
          color: #4fb3e6;
          margin-bottom: 6px;
          font-size: 14px;
          font-weight: bold;
        }
        .form-group input, .form-group select {
          width: 100%;
          padding: 10px;
          background: #1a1a2e;
          border: 1px solid #0f3460;
          border-radius: 4px;
          color: #eee;
          font-family: 'Courier New', monospace;
          font-size: 14px;
        }
        .form-group input:focus, .form-group select:focus {
          outline: none;
          border-color: #4fb3e6;
        }
        .form-actions {
          display: flex;
          gap: 10px;
          justify-content: flex-end;
          margin-top: 20px;
        }
        
        .agents-container {
          padding: 20px;
          height: calc(100vh - 80px);
          overflow: auto;
          position: relative;
          background-image: 
            linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px);
          background-size: 50px 50px;
        }
        
        .pixel-agent {
          position: absolute;
          cursor: pointer;
          transition: all 0.3s ease;
          text-align: center;
        }
        .pixel-agent:hover {
          transform: scale(1.1);
          z-index: 10;
        }
        .pixel-agent canvas {
          image-rendering: pixelated;
        }
        .agent-name {
          font-size: 12px;
          margin-top: 4px;
          color: #fff;
        }
        .agent-state {
          font-size: 10px;
          color: #888;
        }
        .typing-indicator {
          display: flex;
          gap: 2px;
          justify-content: center;
          font-size: 16px;
          color: #4fb3e6;
        }
        .typing-dot {
          animation: typing 1s ease-in-out infinite;
        }
        .typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .typing-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes typing {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        .working { animation: bounce 0.5s ease-in-out infinite; }
        
        .chat-panel {
          position: fixed;
          right: 20px;
          top: 80px;
          width: 400px;
          height: calc(100vh - 100px);
          background: #16213e;
          border: 1px solid #0f3460;
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          z-index: 200;
        }
        .chat-header {
          padding: 12px;
          border-bottom: 1px solid #0f3460;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .chat-header h3 { color: #4fb3e6; margin: 0; }
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 12px;
        }
        .chat-message {
          margin-bottom: 12px;
          padding: 10px;
          border-radius: 4px;
          background: #1a1a2e;
        }
        .chat-message.user { border-left: 3px solid #4fb3e6; }
        .chat-message.assistant { border-left: 3px solid #4ade80; }
        .message-role { font-size: 11px; color: #888; margin-bottom: 4px; }
        .message-content { color: #eee; line-height: 1.4; }
        .chat-input-form {
          display: flex;
          gap: 8px;
          padding: 12px;
          border-top: 1px solid #0f3460;
        }
        .chat-input {
          flex: 1;
          padding: 10px;
          background: #1a1a2e;
          border: 1px solid #0f3460;
          border-radius: 4px;
          color: #eee;
          font-family: 'Courier New', monospace;
        }
        .btn-send {
          padding: 10px 20px;
          background: #4fb3e6;
          color: #1a1a2e;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-weight: bold;
        }
        .no-agents {
          text-align: center;
          color: #888;
          padding: 40px;
          font-size: 16px;
        }
        .provider-info {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #0f3460;
        }
        .provider-info h3 { color: #4fb3e6; margin-bottom: 10px; }
        .provider-info ul { list-style: none; padding: 0; }
        .provider-info li { padding: 6px 0; color: #ccc; }
      </style>
    </head>
    <body>
      <div id="app">
        <div class="ui-controls">
          <button class="btn btn-primary" id="addAgentBtn">+ Add Agent</button>
        </div>
        <div class="agents-container" id="agentsContainer"></div>
      </div>

      <script>
        const vscode = acquireVsCodeApi();
        let agents = [];
        let selectedAgent = null;

        window.addEventListener('message', event => {
          const message = event.data;
          switch (message.command) {
            case 'agents-list':
              agents = message.agents;
              renderAgents();
              break;
            case 'agent-created':
              agents.push(message.agent);
              renderAgents();
              break;
            case 'agent-removed':
              agents = agents.filter(a => a.id !== message.agentId);
              renderAgents();
              break;
            case 'message-response':
              addChatMessage(message.response.content, 'assistant');
              updateAgentState(message.agentId, 'idle');
              break;
            case 'message-error':
              addChatMessage('Error: ' + message.error, 'error');
              updateAgentState(message.agentId, 'error');
              break;
          }
        });

        vscode.postMessage({ command: 'list-agents' });

        document.getElementById('addAgentBtn').addEventListener('click', () => {
          showAddAgentModal();
        });

        function showAddAgentModal() {
          const modal = document.createElement('div');
          modal.className = 'modal-overlay';
          modal.innerHTML = \`
            <div class="modal-content">
              <div class="modal-header">
                <h2>Create New Agent</h2>
                <button class="btn-close">&times;</button>
              </div>
              <form id="agentForm">
                <div class="form-group">
                  <label>Agent Name</label>
                  <input type="text" id="agentName" required placeholder="My AI Assistant" />
                </div>
                <div class="form-group">
                  <label>Provider</label>
                  <select id="agentProvider" required>
                    <option value="openai">🔵 OpenAI (GPT-4, o1, o3)</option>
                    <option value="claude">🟣 Claude (Anthropic)</option>
                    <option value="qwen">🟠 Qwen (Alibaba)</option>
                    <option value="gemini">🟢 Google Gemini</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>API Key</label>
                  <input type="password" id="agentApiKey" required placeholder="sk-..." />
                </div>
                <div class="form-group">
                  <label>Model</label>
                  <input type="text" id="agentModel" required placeholder="gpt-4" />
                </div>
                <div class="form-group">
                  <label>Runtime Type</label>
                  <select id="runtimeType" required>
                    <option value="direct-api">Direct API (Chat)</option>
                  </select>
                </div>
                <div class="form-actions">
                  <button type="button" class="btn btn-secondary btn-cancel">Cancel</button>
                  <button type="submit" class="btn btn-primary">Create Agent</button>
                </div>
              </form>
              <div class="provider-info">
                <h3>Supported Providers:</h3>
                <ul>
                  <li>🔵 <strong>OpenAI</strong> - GPT-4, GPT-4o, o1, o3</li>
                  <li>🟣 <strong>Claude</strong> - Opus, Sonnet, Haiku</li>
                  <li>🟠 <strong>Qwen</strong> - Turbo, Plus, Max</li>
                  <li>🟢 <strong>Gemini</strong> - 1.5 Pro, 2.0 Flash</li>
                </ul>
              </div>
            </div>
          \`;

          modal.querySelector('.btn-cancel').addEventListener('click', () => modal.remove());
          modal.querySelector('.btn-close').addEventListener('click', () => modal.remove());
          modal.querySelector('#agentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const data = {
              name: document.getElementById('agentName').value,
              provider: document.getElementById('agentProvider').value,
              apiKey: document.getElementById('agentApiKey').value,
              model: document.getElementById('agentModel').value,
              runtimeType: document.getElementById('runtimeType').value,
              position: {
                x: 100 + Math.random() * 800,
                y: 100 + Math.random() * 600
              }
            };
            vscode.postMessage({ command: 'create-agent', data });
            modal.remove();
          });
          modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
          document.body.appendChild(modal);
        }

        function renderAgents() {
          const container = document.getElementById('agentsContainer');
          container.innerHTML = '';

          if (agents.length === 0) {
            container.innerHTML = '<div class="no-agents">No agents configured. Click "Add Agent" to start!</div>';
            return;
          }

          agents.forEach(agent => {
            const agentEl = document.createElement('div');
            agentEl.className = 'pixel-agent';
            agentEl.style.left = agent.position.x + 'px';
            agentEl.style.top = agent.position.y + 'px';
            if (agent.state === 'working') agentEl.classList.add('working');

            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 80;
            const ctx = canvas.getContext('2d');
            drawAgentSprite(ctx, agent.provider, agent.state);

            const nameEl = document.createElement('div');
            nameEl.className = 'agent-name';
            nameEl.textContent = agent.name;

            const stateEl = document.createElement('div');
            stateEl.className = 'agent-state';
            stateEl.textContent = agent.state.toUpperCase();

            agentEl.appendChild(canvas);
            agentEl.appendChild(nameEl);
            agentEl.appendChild(stateEl);

            if (agent.state === 'working') {
              const typingEl = document.createElement('div');
              typingEl.className = 'typing-indicator';
              typingEl.innerHTML = '<span class="typing-dot">.</span><span class="typing-dot">.</span><span class="typing-dot">.</span>';
              agentEl.appendChild(typingEl);
            }

            agentEl.addEventListener('click', () => {
              selectedAgent = agent;
              showChatPanelForAgent(agent);
            });

            agentEl.addEventListener('contextmenu', (e) => {
              e.preventDefault();
              if (confirm(\`Remove \${agent.name}?\`)) {
                vscode.postMessage({ command: 'remove-agent', agentId: agent.id });
              }
            });

            container.appendChild(agentEl);
          });
        }

        function drawAgentSprite(ctx, provider, state) {
          const colors = {
            openai: '#4fb3e6',
            claude: '#a855f7',
            qwen: '#fb923c',
            gemini: '#4ade80',
            default: '#888888'
          };
          const color = colors[provider] || colors.default;
          ctx.fillStyle = color;

          const pixelSize = 4;
          const sprite = [
            "0000000110000000",
            "0000001111000000",
            "0000001111000000",
            "0000000110000000",
            "0000001111000000",
            "0000011111100000",
            "0000011111100000",
            "0000011111100000",
            "0000001111000000",
            "0000001111000000",
            "0000000110000000",
            "0000001111000000",
            "0000011111100000",
            "0000011001100000",
          ];

          sprite.forEach((row, y) => {
            for (let x = 0; x < row.length; x++) {
              if (row[x] === '1') {
                ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
              }
            }
          });
        }

        function showChatPanelForAgent(agent) {
          if (document.querySelector('.chat-panel')) {
            document.querySelector('.chat-panel').remove();
            return;
          }

          const chatPanel = document.createElement('div');
          chatPanel.className = 'chat-panel';
          chatPanel.innerHTML = \`
            <div class="chat-header">
              <h3>\${agent.name}</h3>
              <button class="btn-close">&times;</button>
            </div>
            <div class="chat-messages" id="chatMessages"></div>
            <form class="chat-input-form" id="chatForm">
              <input type="text" class="chat-input" id="chatInput" placeholder="Type your message..." />
              <button type="submit" class="btn-send">Send</button>
            </form>
          \`;

          chatPanel.querySelector('.btn-close').addEventListener('click', () => chatPanel.remove());
          chatPanel.querySelector('#chatForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const input = chatPanel.querySelector('#chatInput');
            const message = input.value.trim();
            if (!message) return;

            addChatMessage(message, 'user');
            input.value = '';
            updateAgentState(agent.id, 'working');

            vscode.postMessage({
              command: 'send-message',
              agentId: agent.id,
              message: message
            });
          });

          document.body.appendChild(chatPanel);
        }

        function addChatMessage(content, role) {
          const chatMessages = document.querySelector('.chat-messages');
          if (!chatMessages) return;

          const msgEl = document.createElement('div');
          msgEl.className = 'chat-message ' + role;
          msgEl.innerHTML = \`
            <div class="message-role">\${role}</div>
            <div class="message-content">\${content}</div>
          \`;
          chatMessages.appendChild(msgEl);
          chatMessages.scrollTop = chatMessages.scrollHeight;
        }

        function updateAgentState(agentId, state) {
          const agent = agents.find(a => a.id === agentId);
          if (agent) {
            agent.state = state;
            renderAgents();
          }
        }
      </script>
    </body>
    </html>`;
  }
}
