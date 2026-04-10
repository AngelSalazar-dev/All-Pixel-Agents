import React, { useState } from 'react';
import { useAgentStore } from '../store/agent-store';

export const SettingsPanel = ({ onClose }) => {
  const { agents, removeAgent, selected_agent } = useAgentStore();
  const [confirmDelete, setConfirmDelete] = useState(null);

  const handleDelete = async (agentId) => {
    if (confirmDelete === agentId) {
      await removeAgent(agentId);
      setConfirmDelete(null);
    } else {
      setConfirmDelete(agentId);
      setTimeout(() => setConfirmDelete(null), 3000);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="btn-close" onClick={onClose}>×</button>
        </div>

        <div className="settings-section">
          <h3>Active Agents ({agents.length})</h3>
          
          {agents.length === 0 ? (
            <p className="no-agents">No agents configured yet. Click "Add Agent" to get started!</p>
          ) : (
            <div className="agents-list">
              {agents.map((agent) => (
                <div key={agent.id} className="agent-item">
                  <div className="agent-info">
                    <div className="agent-name">{agent.name}</div>
                    <div className="agent-meta">
                      <span className="agent-provider">{agent.provider}</span>
                      <span className="agent-model">{agent.model}</span>
                      <span className={`agent-state state-${agent.state}`}>{agent.state}</span>
                    </div>
                  </div>
                  <button
                    className={`btn-delete ${confirmDelete === agent.id ? 'confirm' : ''}`}
                    onClick={() => handleDelete(agent.id)}
                  >
                    {confirmDelete === agent.id ? 'Click again to confirm' : 'Delete'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="settings-section">
          <h3>Configuration</h3>
          <div className="config-info">
            <div className="config-item">
              <label>Workspace Path</label>
              <input type="text" defaultValue="./workspace" readOnly />
            </div>
            <div className="config-item">
              <label>Auto-save Interval</label>
              <input type="text" defaultValue="30s" readOnly />
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h3>Supported AI Providers</h3>
          <div className="providers-grid">
            <div className="provider-card">
              <div className="provider-icon">🔵</div>
              <div className="provider-name">OpenAI</div>
              <div className="provider-models">GPT-4, GPT-3.5</div>
            </div>
            <div className="provider-card">
              <div className="provider-icon">🟣</div>
              <div className="provider-name">Claude</div>
              <div className="provider-models">Opus, Sonnet, Haiku</div>
            </div>
            <div className="provider-card">
              <div className="provider-icon">🟠</div>
              <div className="provider-name">Qwen</div>
              <div className="provider-models">Turbo, Plus, Max</div>
            </div>
            <div className="provider-card">
              <div className="provider-icon">⚙️</div>
              <div className="provider-name">Custom</div>
              <div className="provider-models">OpenAI-compatible</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
