import { useState } from 'react'
import { vscode } from '../vscodeApi.js'

interface AgentModalProps {
  isOpen: boolean
  onClose: () => void
}

type AgentType = 'terminal' | 'openai' | 'claude' | 'qwen' | 'openclaw' | null

interface ProviderInfo {
  id: AgentType
  name: string
  description: string
  icon: string
  color: string
  requiresConfig: boolean
  defaultModel: string
  apiKeyPlaceholder: string
  modelPlaceholder: string
}

const AGENT_TYPES: ProviderInfo[] = [
  {
    id: 'terminal',
    name: 'OpenCode Terminal',
    description: 'Start a new OpenCode session in VS Code terminal',
    icon: '🖥️',
    color: '#5ac88c',
    requiresConfig: false,
    defaultModel: '',
    apiKeyPlaceholder: '',
    modelPlaceholder: '',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'GPT-4, o1, o3 and more',
    icon: '🔵',
    color: '#4fb3e6',
    requiresConfig: true,
    defaultModel: 'gpt-4',
    apiKeyPlaceholder: 'sk-...',
    modelPlaceholder: 'gpt-4, gpt-4o, o1, etc.',
  },
  {
    id: 'claude',
    name: 'Claude',
    description: 'Anthropic Claude (Opus, Sonnet, Haiku)',
    icon: '🟣',
    color: '#a855f7',
    requiresConfig: true,
    defaultModel: 'claude-3-sonnet-20240229',
    apiKeyPlaceholder: 'sk-ant-...',
    modelPlaceholder: 'claude-3-sonnet-20240229, etc.',
  },
  {
    id: 'qwen',
    name: 'Qwen',
    description: 'Alibaba Qwen (Turbo, Plus, Max)',
    icon: '🟠',
    color: '#fb923c',
    requiresConfig: true,
    defaultModel: 'qwen-turbo',
    apiKeyPlaceholder: 'sk-...',
    modelPlaceholder: 'qwen-turbo, qwen-plus, etc.',
  },
  {
    id: 'openclaw',
    name: 'OpenClaw',
    description: 'Local OpenClaw gateway',
    icon: '⚙️',
    color: '#4ade80',
    requiresConfig: true,
    defaultModel: 'openclaw-default',
    apiKeyPlaceholder: 'ws://localhost:18789',
    modelPlaceholder: 'openclaw-default',
  },
]

const modalBackdrop: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  background: 'rgba(0, 0, 0, 0.5)',
  zIndex: 49,
}

const modalContent: React.CSSProperties = {
  position: 'fixed',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  zIndex: 50,
  background: 'var(--pixel-bg)',
  border: '2px solid var(--pixel-border)',
  borderRadius: 0,
  padding: '4px',
  boxShadow: 'var(--pixel-shadow)',
  minWidth: 280,
  maxWidth: 400,
  maxHeight: '80vh',
  overflowY: 'auto',
  fontFamily: 'var(--vscode-font-family)',
  fontSize: 'var(--vscode-font-size)',
  fontWeight: 'var(--vscode-font-weight)',
}

const modalHeader: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '4px 10px',
  borderBottom: '1px solid var(--pixel-border)',
  marginBottom: '4px',
}

const modalTitle: React.CSSProperties = {
  fontFamily: 'var(--vscode-font-family)',
  fontSize: 'var(--vscode-font-size)',
  fontWeight: 'var(--vscode-font-weight)',
  color: 'rgba(255, 255, 255, 0.9)',
  margin: 0,
}

const closeBtn: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  borderRadius: 0,
  color: 'rgba(255, 255, 255, 0.6)',
  fontFamily: 'var(--vscode-font-family)',
  fontSize: 'var(--vscode-font-size)',
  fontWeight: 'var(--vscode-font-weight)',
  cursor: 'pointer',
  padding: '0 4px',
  lineHeight: 1,
}

const agentTypeList: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
}

const agentTypeBtn = (hovered: boolean): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  padding: '6px 10px',
  fontFamily: 'var(--vscode-font-family)',
  fontSize: 'var(--vscode-font-size)',
  fontWeight: 'var(--vscode-font-weight)',
  color: 'rgba(255, 255, 255, 0.8)',
  background: hovered ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
  border: 'none',
  borderRadius: 0,
  cursor: 'pointer',
  textAlign: 'left',
})

const configForm: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  padding: '8px 12px',
}

const formGroup: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
}

const formLabel: React.CSSProperties = {
  fontFamily: 'var(--vscode-font-family)',
  fontSize: '11px',
  fontWeight: 'var(--vscode-font-weight)',
  color: 'rgba(255, 255, 255, 0.7)',
}

const formInput: React.CSSProperties = {
  width: '100%',
  background: 'rgba(255, 255, 255, 0.06)',
  color: 'rgba(255, 255, 255, 0.9)',
  border: '2px solid var(--pixel-border)',
  borderRadius: 0,
  padding: '6px 10px',
  fontFamily: 'var(--vscode-font-family)',
  fontSize: 'var(--vscode-font-size)',
  outline: 'none',
  boxSizing: 'border-box',
}

const formActions: React.CSSProperties = {
  display: 'flex',
  gap: 8,
  justifyContent: 'flex-end',
  paddingTop: 8,
}

const createBtn: React.CSSProperties = {
  padding: '6px 24px',
  background: 'rgba(90, 200, 140, 0.3)',
  color: 'rgba(200, 255, 220, 0.95)',
  border: '2px solid #5ac88c',
  borderRadius: 0,
  cursor: 'pointer',
  fontFamily: 'var(--vscode-font-family)',
  fontSize: 'var(--vscode-font-size)',
  fontWeight: 'var(--vscode-font-weight)',
}

const createBtnDisabled: React.CSSProperties = {
  ...createBtn,
  background: 'rgba(255, 255, 255, 0.06)',
  color: 'rgba(255, 255, 255, 0.3)',
  border: '2px solid var(--pixel-border)',
  cursor: 'not-allowed',
}

const backBtn: React.CSSProperties = {
  padding: '6px 12px',
  background: 'transparent',
  color: 'rgba(255, 255, 255, 0.7)',
  border: '2px solid var(--pixel-border)',
  borderRadius: 0,
  cursor: 'pointer',
  fontFamily: 'var(--vscode-font-family)',
  fontSize: 'var(--vscode-font-size)',
  fontWeight: 'var(--vscode-font-weight)',
}

const errorMsg: React.CSSProperties = {
  color: '#e55',
  fontSize: '12px',
  padding: '4px 0',
}

export function AgentModal({ isOpen, onClose }: AgentModalProps) {
  const [hoveredType, setHoveredType] = useState<string | null>(null)
  const [selectedType, setSelectedType] = useState<AgentType>(null)
  const [formData, setFormData] = useState({
    name: '',
    apiKey: '',
    model: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleClose = () => {
    setSelectedType(null)
    setFormData({ name: '', apiKey: '', model: '' })
    setError('')
    onClose()
  }

  const handleSelectType = (type: AgentType) => {
    if (type === 'terminal') {
      vscode.postMessage({ type: 'openAgentSession' })
      handleClose()
      return
    }

    const info = AGENT_TYPES.find(a => a.id === type)
    setSelectedType(type)
    setFormData({
      name: info?.name || '',
      apiKey: '',
      model: info?.defaultModel || '',
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      vscode.postMessage({
        type: 'createAiAgent',
        config: {
          name: formData.name,
          provider: selectedType,
          apiKey: formData.apiKey,
          model: formData.model,
        },
      })
      handleClose()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create agent'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const selectedProvider = AGENT_TYPES.find(a => a.id === selectedType)

  return (
    <>
      {/* Dark backdrop — click to close */}
      <div
        onClick={handleClose}
        style={modalBackdrop}
      />
      {/* Centered modal */}
      <div style={modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeader}>
          <span style={modalTitle}>
            {selectedType ? `Configure ${selectedProvider?.name}` : 'Select Agent Type'}
          </span>
          <button
            onClick={handleClose}
            onMouseEnter={() => setHoveredType('close')}
            onMouseLeave={() => setHoveredType(null)}
            style={{
              ...closeBtn,
              background: hoveredType === 'close' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
            }}
          >
            X
          </button>
        </div>

        {!selectedType ? (
          <div style={agentTypeList}>
            {AGENT_TYPES.map((type) => (
              <button
                key={type.id}
                onClick={() => handleSelectType(type.id)}
                onMouseEnter={() => setHoveredType(type.id)}
                onMouseLeave={() => setHoveredType(null)}
                style={agentTypeBtn(hoveredType === type.id)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{type.icon}</span>
                  <span>{type.name}</span>
                </span>
                <span style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)' }}>
                  {type.description}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={configForm}>
            <div style={formGroup}>
              <label style={formLabel}>Agent Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="My AI Assistant"
                required
                style={formInput}
              />
            </div>

            <div style={formGroup}>
              <label style={formLabel}>
                {selectedType === 'openclaw' ? 'Gateway URL' : 'API Key'}
              </label>
              <input
                type="password"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                placeholder={selectedProvider?.apiKeyPlaceholder || 'sk-...'}
                required={selectedType !== 'openclaw'}
                style={formInput}
              />
            </div>

            <div style={formGroup}>
              <label style={formLabel}>Model</label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder={selectedProvider?.modelPlaceholder || 'Model name'}
                required
                style={formInput}
              />
            </div>

            {error && <div style={errorMsg}>{error}</div>}

            <div style={formActions}>
              <button
                type="button"
                onClick={() => {
                  setSelectedType(null)
                  setFormData({ name: '', apiKey: '', model: '' })
                  setError('')
                }}
                style={backBtn}
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={loading}
                style={loading || !formData.name || !formData.model ? createBtnDisabled : createBtn}
              >
                {loading ? 'Creating...' : 'Create Agent'}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  )
}
