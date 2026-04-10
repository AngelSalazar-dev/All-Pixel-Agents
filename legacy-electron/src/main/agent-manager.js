import { app } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { AIProviderFactory } from '../shared/ai-providers/factory.js';

export class AgentManager {
  constructor(mainWindow) {
    this.mainWindow = mainWindow;
    this.agents = new Map();
    this.dbPath = path.join(app.getPath('userData'), 'workspace.json');
    this.db = new Low(new JSONFile(this.dbPath), { agents: [], workspace: null });
  }

  async createAgent(config) {
    const id = uuidv4();
    const { provider, apiKey, model, name, position } = config;

    try {
      const aiProvider = AIProviderFactory.create(provider, {
        apiKey,
        model,
        onEvent: (event) => this.emitAgentEvent(id, event),
      });

      const agent = {
        id,
        name,
        provider,
        model,
        position: position || { x: 0, y: 0 },
        state: 'idle', // idle, working, waiting, error
        aiProvider,
        createdAt: Date.now(),
      };

      this.agents.set(id, agent);
      await this.saveToDB();

      this.emitAgentEvent(id, {
        type: 'agent-created',
        agent: {
          id: agent.id,
          name: agent.name,
          provider: agent.provider,
          model: agent.model,
          position: agent.position,
          state: agent.state,
        },
      });

      return agent;
    } catch (error) {
      this.emitAgentEvent(id, {
        type: 'agent-error',
        error: error.message,
      });
      throw error;
    }
  }

  async removeAgent(agentId) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    // Cleanup AI provider
    if (agent.aiProvider.cleanup) {
      await agent.aiProvider.cleanup();
    }

    this.agents.delete(agentId);
    await this.saveToDB();

    this.emitAgentEvent(agentId, {
      type: 'agent-removed',
      agentId,
    });
  }

  listAgents() {
    return Array.from(this.agents.values()).map(agent => ({
      id: agent.id,
      name: agent.name,
      provider: agent.provider,
      model: agent.model,
      position: agent.position,
      state: agent.state,
      createdAt: agent.createdAt,
    }));
  }

  async sendMessage(agentId, message) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    agent.state = 'working';
    this.emitAgentEvent(agentId, {
      type: 'state-change',
      agentId,
      state: 'working',
    });

    try {
      const response = await agent.aiProvider.sendMessage(message);
      
      agent.state = 'idle';
      this.emitAgentEvent(agentId, {
        type: 'state-change',
        agentId,
        state: 'idle',
        response,
      });

      return response;
    } catch (error) {
      agent.state = 'error';
      this.emitAgentEvent(agentId, {
        type: 'state-change',
        agentId,
        state: 'error',
        error: error.message,
      });
      throw error;
    }
  }

  getAgentState(agentId) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    return {
      id: agent.id,
      name: agent.name,
      provider: agent.provider,
      model: agent.model,
      position: agent.position,
      state: agent.state,
    };
  }

  emitAgentEvent(agentId, event) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send('agent-event', {
        agentId,
        ...event,
        timestamp: Date.now(),
      });
    }
  }

  async saveWorkspace(workspace) {
    await this.db.read();
    this.db.data.workspace = workspace;
    await this.db.write();
  }

  async loadWorkspace() {
    await this.db.read();
    return this.db.data.workspace;
  }

  async saveToDB() {
    await this.db.read();
    this.db.data.agents = this.listAgents();
    await this.db.write();
  }

  cleanup() {
    for (const [, agent] of this.agents) {
      if (agent.aiProvider.cleanup) {
        agent.aiProvider.cleanup();
      }
    }
    this.agents.clear();
  }
}
