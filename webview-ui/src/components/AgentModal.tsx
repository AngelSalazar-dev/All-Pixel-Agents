import React, { useState } from 'react';
import { vscode } from '../vscodeApi';

interface AgentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AgentModal: React.FC<AgentModalProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    provider: 'openai',
    apiKey: '',
    model: '',
    baseURL: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      vscode.postMessage({
        type: 'createAiAgent',
        config: formData
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create agent');
    } finally {
      setLoading(false);
    }
  };

  const providers = [
    { id: 'openai', name: 'OpenAI', defaultModel: 'gpt-4' },
    { id: 'claude', name: 'Claude (Anthropic)', defaultModel: 'claude-3-sonnet-20240229' },
    { id: 'qwen', name: 'Qwen (Alibaba)', defaultModel: 'qwen-turbo' },
    { id: 'openclaw', name: 'OpenClaw', defaultModel: 'openclaw-default' },
    { id: 'terminal', name: 'VS Code Terminal', defaultModel: '' },
  ];

  const handleProviderChange = (providerId: string) => {
    if (providerId === 'terminal') {
        vscode.postMessage({ type: 'openAgentSession' });
        onClose();
        return;
    }
    const info = providers.find(p => p.id === providerId);
    setFormData({
      ...formData,
      provider: providerId,
      model: info?.defaultModel || '',
    });
  };

  return (
    <div className="modal-overlay" style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
    }} onClick={onClose}>
      <div className="modal-content" style={{
          background: 'var(--vscode-editor-background)',
          color: 'var(--vscode-editor-foreground)',
          padding: '24px',
          width: '400px',
          border: '1px solid var(--vscode-panel-border)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)'
      }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ margin: 0 }}>Create New Agent</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '20px' }}>×</button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px' }}>Agent Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="My AI Assistant"
              required
              style={{ width: '100%', background: 'var(--vscode-input-background)', color: 'var(--vscode-input-foreground)', border: '1px solid var(--vscode-input-border)', padding: '4px 8px' }}
            />
          </div>

          <div className="form-group">
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px' }}>AI Provider</label>
            <select
              value={formData.provider}
              onChange={(e) => handleProviderChange(e.target.value)}
              style={{ width: '100%', background: 'var(--vscode-input-background)', color: 'var(--vscode-input-foreground)', border: '1px solid var(--vscode-input-border)', padding: '4px 8px' }}
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {formData.provider !== 'terminal' && (
            <>
              <div className="form-group">
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px' }}>
                    {formData.provider === 'openclaw' ? 'Gateway URL' : 'API Key'}
                </label>
                <input
                  type="password"
                  value={formData.apiKey}
                  onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                  placeholder={formData.provider === 'openclaw' ? 'ws://localhost:18789' : 'sk-...'}
                  required={formData.provider !== 'openclaw'}
                  style={{ width: '100%', background: 'var(--vscode-input-background)', color: 'var(--vscode-input-foreground)', border: '1px solid var(--vscode-input-border)', padding: '4px 8px' }}
                />
              </div>

              <div className="form-group">
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px' }}>Model</label>
                <input
                  type="text"
                  value={formData.model}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  required
                  style={{ width: '100%', background: 'var(--vscode-input-background)', color: 'var(--vscode-input-foreground)', border: '1px solid var(--vscode-input-border)', padding: '4px 8px' }}
                />
              </div>
            </>
          )}

          {error && <div style={{ color: 'var(--vscode-errorForeground)', fontSize: '12px' }}>{error}</div>}

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button type="button" onClick={onClose} style={{ padding: '4px 12px', background: 'transparent', color: 'inherit', border: '1px solid var(--vscode-panel-border)', cursor: 'pointer' }}>
              Cancel
            </button>
            <button type="submit" disabled={loading} style={{ padding: '4px 24px', background: 'var(--vscode-button-background)', color: 'var(--vscode-button-foreground)', border: 'none', cursor: 'pointer' }}>
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
