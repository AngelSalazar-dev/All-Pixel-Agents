import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  createAgent: (config) => ipcRenderer.invoke('create-agent', config),
  removeAgent: (agentId) => ipcRenderer.invoke('remove-agent', agentId),
  listAgents: () => ipcRenderer.invoke('list-agents'),
  sendMessage: (agentId, message) => ipcRenderer.invoke('send-message', agentId, message),
  getAgentState: (agentId) => ipcRenderer.invoke('get-agent-state', agentId),
  saveWorkspace: (workspace) => ipcRenderer.invoke('save-workspace', workspace),
  loadWorkspace: () => ipcRenderer.invoke('load-workspace'),
  onAgentEvent: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('agent-event', subscription);
    return () => ipcRenderer.removeListener('agent-event', subscription);
  },
});
