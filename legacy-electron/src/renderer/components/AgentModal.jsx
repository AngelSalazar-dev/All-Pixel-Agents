import React, { useState } from 'react';
import { useAgentStore } from '../store/agent-store';
import { AIProviderFactory } from '../../shared/ai-providers/factory.js';

export const AgentModal = ({ onClose }) => {
  const { addAgent } = useAgentStore();
  const [formData, setFormData] = useState({
    name: '',
    provider: 'openai',
    apiKey: '',
    model: '',
    baseURL: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const providers = AIProviderFactory.getAvailableProviders();
  const selectedProvider = AIProviderFactory.getProviderInfo(formData.provider);
  const availableModels = selectedProvider ? [] : []; // Will be populated based on provider

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await addAgent({
        ...formData,
        position: {
          x: 100 + Math.random() * 800,
          y: 100 + Math.random() * 600,
        },
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create agent');
    } finally {
      setLoading(false);
    }
  };

  const handleProviderChange = (provider) => {
    const providerInfo = AIProviderFactory.getProviderInfo(provider);
    setFormData({
      ...formData,
      provider,
      model: providerInfo?.defaultModel || '',
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Agent</h2>
          <button className="btn-close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="agent-form">
          <div className="form-group">
            <label htmlFor="name">Agent Name</label>
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="My AI Assistant"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="provider">AI Provider</label>
            <select
              id="provider"
              value={formData.provider}
              onChange={(e) => handleProviderChange(e.target.value)}
            >
              {providers.map((p) => {
                const info = AIProviderFactory.getProviderInfo(p);
                return (
                  <option key={p} value={p}>
                    {info?.name || p}
                  </option>
                );
              })}
              <option value="custom">Custom (OpenAI-compatible)</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="model">Model</label>
            <input
              type="text"
              id="model"
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
              placeholder={selectedProvider?.defaultModel || 'Model name'}
              required
            />
          </div>

          {(formData.provider === 'custom' || formData.provider === 'openclaw') && (
            <div className="form-group">
              <label htmlFor="baseURL">
                {formData.provider === 'openclaw' ? 'Gateway URL' : 'Base URL'}
              </label>
              <input
                type="text"
                id="baseURL"
                value={formData.baseURL}
                onChange={(e) => setFormData({ ...formData, baseURL: e.target.value })}
                placeholder={formData.provider === 'openclaw' ? 'ws://localhost:18789' : 'https://your-api.com/v1'}
                required
              />
            </div>
          )}

          {formData.provider === 'openclaw' && (
            <div className="form-group">
              <label htmlFor="apiKey">Access Token (Optional)</label>
              <input
                type="password"
                id="apiKey"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                placeholder="OpenClaw Token"
              />
            </div>
          )}

          {formData.provider !== 'openclaw' && (
            <div className="form-group">
              <label htmlFor="apiKey">API Key</label>
              <input
                type="password"
                id="apiKey"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                placeholder="sk-..."
                required
              />
            </div>
          )}

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating...' : 'Create Agent'}
            </button>
          </div>
        </form>

        <div className="provider-info">
          <h3>Supported Providers:</h3>
          <ul>
            <li>🔵 <strong>OpenAI</strong> - GPT-4, GPT-3.5, etc.</li>
            <li>🟣 <strong>Claude (Anthropic)</strong> - Claude 3 Opus, Sonnet, Haiku</li>
            <li>🟠 <strong>Qwen (Alibaba)</strong> - Qwen Turbo, Plus, Max</li>
            <li>🐉 <strong>OpenClaw</strong> - Autonomous Local Agents with Skills</li>
            <li>⚙️ <strong>Custom</strong> - Any OpenAI-compatible API</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
