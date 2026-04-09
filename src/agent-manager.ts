import * as vscode from 'vscode';
import { v4 as uuidv4 } from 'uuid';
import { BaseAIProvider } from './ai-providers/base';
import { AIProviderFactory } from './ai-providers/factory';

interface Agent {
  id: string;
  name: string;
  provider: string;
  model: string;
  position: { x: number; y: number };
  state: 'idle' | 'working' | 'error';
  createdAt: number;
}

interface AgentConfig {
  name: string;
  provider: string;
  apiKey: string;
  model: string;
  position?: { x: number; y: number };
}

export class AgentManager {
  private agents: Map<string, Agent & { aiProvider?: BaseAIProvider }> = new Map();
  private context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.loadAgents();
  }

  async createAgent(config: AgentConfig) {
    const id = uuidv4();
    const { provider, apiKey, model, name } = config;

    try {
      const aiProvider = AIProviderFactory.create(provider, {
        apiKey,
        model,
        onEvent: (event) => this.emitAgentEvent(id, event),
      });

      const agent: Agent & { aiProvider?: BaseAIProvider } = {
        id,
        name,
        provider,
        model,
        position: config.position || {
          x: 100 + Math.random() * 800,
          y: 100 + Math.random() * 600,
        },
        state: 'idle',
        aiProvider,
        createdAt: Date.now(),
      };

      this.agents.set(id, agent);
      this.saveAgents();

      return this.sanitizeAgent(agent);
    } catch (error: any) {
      throw new Error(`Failed to create agent: ${error.message}`);
    }
  }

  async removeAgent(agentId: string) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    // Cleanup AI provider
    if (agent.aiProvider?.cleanup) {
      await agent.aiProvider.cleanup();
    }

    this.agents.delete(agentId);
    this.saveAgents();
  }

  listAgents(): Agent[] {
    return Array.from(this.agents.values()).map(agent => this.sanitizeAgent(agent));
  }

  async sendMessage(agentId: string, message: string) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    if (!agent.aiProvider) {
      throw new Error(`Agent ${agentId} has no AI provider`);
    }

    agent.state = 'working';
    this.saveAgents();

    try {
      const response = await agent.aiProvider.sendMessage(message);
      agent.state = 'idle';
      this.saveAgents();
      return response;
    } catch (error: any) {
      agent.state = 'error';
      this.saveAgents();
      throw error;
    }
  }

  getAgentState(agentId: string): Agent | undefined {
    const agent = this.agents.get(agentId);
    return agent ? this.sanitizeAgent(agent) : undefined;
  }

  private emitAgentEvent(agentId: string, event: any) {
    console.log(`Agent ${agentId} event:`, event);
    // In a real implementation, you could emit events to the webview
  }

  private sanitizeAgent(agent: Agent & { aiProvider?: BaseAIProvider }): Agent {
    const { aiProvider, ...sanitized } = agent as any;
    return sanitized;
  }

  private saveAgents() {
    const agentsList = this.listAgents();
    this.context.globalState.update('allPixelAgents.agents', agentsList);
  }

  private loadAgents() {
    const agentsList = this.context.globalState.get<Agent[]>('allPixelAgents.agents', []);
    agentsList.forEach(agent => {
      this.agents.set(agent.id, { ...agent, aiProvider: undefined });
    });
  }
}
