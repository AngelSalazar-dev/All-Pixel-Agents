import * as vscode from 'vscode';
import { v4 as uuidv4 } from 'uuid';
import { BaseAIProvider } from './ai-providers/BaseAIProvider';
import { AIProviderFactory } from './ai-providers/AIProviderFactory';
import { Agent, AgentConfig, AIResponse } from './types';

export class AgentManager {
  private agents: Map<string, Agent & { aiProvider?: BaseAIProvider; chatHistory?: any[] }> = new Map();
  private context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.loadAgents();
  }

  async createAgent(config: AgentConfig) {
    const id = uuidv4();
    const { provider, apiKey, model, name, runtimeType } = config;

    try {
      const aiProvider = AIProviderFactory.create(provider, {
        apiKey,
        model,
        onEvent: (event) => this.emitAgentEvent(id, event),
      });

      const agent: Agent & { aiProvider?: BaseAIProvider; chatHistory?: any[] } = {
        id,
        name,
        provider,
        model,
        position: config.position || {
          x: 100 + Math.random() * 800,
          y: 100 + Math.random() * 600,
        },
        state: 'idle',
        runtimeType,
        aiProvider,
        chatHistory: [],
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
      agent.aiProvider.cleanup();
    }

    this.agents.delete(agentId);
    this.saveAgents();
  }

  listAgents(): Agent[] {
    return Array.from(this.agents.values()).map(agent => this.sanitizeAgent(agent));
  }

  async sendMessage(agentId: string, message: string): Promise<AIResponse> {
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
      const history = agent.chatHistory || [];
      const response = await agent.aiProvider.sendMessage(message, history);
      
      // Update chat history
      agent.chatHistory = [
        ...history,
        { role: 'user', content: message },
        { role: 'assistant', content: response.content },
      ];
      
      agent.state = 'idle';
      this.saveAgents();
      return response;
    } catch (error: any) {
      agent.state = 'error';
      this.saveAgents();
      throw error;
    }
  }

  updateAgentState(agentId: string, state: Agent['state']) {
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.state = state;
      this.saveAgents();
    }
  }

  updateAgentPosition(agentId: string, position: { x: number; y: number }) {
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.position = position;
      this.saveAgents();
    }
  }

  getAgentState(agentId: string): Agent | undefined {
    const agent = this.agents.get(agentId);
    return agent ? this.sanitizeAgent(agent) : undefined;
  }

  private emitAgentEvent(agentId: string, event: any) {
    console.log(`Agent ${agentId} event:`, event);
  }

  private sanitizeAgent(agent: Agent & { aiProvider?: BaseAIProvider; chatHistory?: any[] }): Agent {
    const { aiProvider, chatHistory, ...sanitized } = agent as any;
    return sanitized;
  }

  private saveAgents() {
    const agentsList = this.listAgents();
    this.context.workspaceState.update('allPixelAgents.agents', agentsList);
  }

  private loadAgents() {
    const agentsList = this.context.workspaceState.get<Agent[]>('allPixelAgents.agents', []);
    agentsList.forEach(agent => {
      this.agents.set(agent.id, { 
        ...agent, 
        aiProvider: undefined,
        chatHistory: [],
      });
    });
  }
}
