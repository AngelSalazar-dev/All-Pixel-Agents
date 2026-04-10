import { create } from 'zustand';

export const useAgentStore = create((set, get) => ({
  agents: [],
  workspace: null,
  selectedAgent: null,

  init: () => {
    // Initialize agents from main process
    get().loadAgents();
  },

  loadAgents: async () => {
    try {
      const agents = await window.electronAPI?.listAgents();
      if (agents) {
        set({ agents });
      }
    } catch (error) {
      console.error('Failed to load agents:', error);
    }
  },

  loadWorkspace: async () => {
    try {
      const workspace = await window.electronAPI?.loadWorkspace();
      if (workspace) {
        set({ workspace });
      }
    } catch (error) {
      console.error('Failed to load workspace:', error);
    }
  },

  addAgent: async (config) => {
    try {
      const agent = await window.electronAPI?.createAgent(config);
      if (agent) {
        set((state) => ({
          agents: [...state.agents, agent],
        }));
        return agent;
      }
    } catch (error) {
      console.error('Failed to create agent:', error);
      throw error;
    }
  },

  removeAgent: async (agentId) => {
    try {
      await window.electronAPI?.removeAgent(agentId);
      set((state) => ({
        agents: state.agents.filter((a) => a.id !== agentId),
      }));
    } catch (error) {
      console.error('Failed to remove agent:', error);
      throw error;
    }
  },

  sendMessage: async (agentId, message) => {
    try {
      const response = await window.electronAPI?.sendMessage(agentId, message);
      return response;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  },

  updateAgentState: (agentId, state) => {
    set((state) => ({
      agents: state.agents.map((agent) =>
        agent.id === agentId ? { ...agent, state } : agent
      ),
    }));
  },

  updateAgentPosition: (agentId, position) => {
    set((state) => ({
      agents: state.agents.map((agent) =>
        agent.id === agentId ? { ...agent, position } : agent
      ),
    }));
  },

  handleAgentEvent: (event) => {
    const { agentId, type, state, agent, error, response, skill, input, result } = event;
    
    set((stateStore) => ({
      agents: stateStore.agents.map((a) => {
        if (a.id !== agentId) return a;
        
        const updatedAgent = { ...a };
        
        if (type === 'state-change') {
          updatedAgent.state = state;
          if (response) updatedAgent.lastResponse = response;
          if (error) updatedAgent.lastError = error;
        } else if (type === 'agent-created') {
          // Agent already exists in store if created from UI, but this handles main process init
          return agent;
        } else if (type === 'skill-call') {
          updatedAgent.state = 'working';
          updatedAgent.currentSkill = skill;
          updatedAgent.skillInput = input;
        } else if (type === 'skill-result') {
          updatedAgent.state = 'working'; // Still working if skill result comes back (might be more skills)
          updatedAgent.lastSkillResult = result;
        }
        
        return updatedAgent;
      }),
    }));
  },

  selectAgent: (agentId) => {
    const agent = get().agents.find((a) => a.id === agentId);
    set({ selected_agent: agent });
  },

  saveWorkspace: async (workspace) => {
    try {
      await window.electronAPI?.saveWorkspace(workspace);
      set({ workspace });
    } catch (error) {
      console.error('Failed to save workspace:', error);
      throw error;
    }
  },
}));
