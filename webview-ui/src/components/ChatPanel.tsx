import React, { useState, useRef, useEffect } from 'react';
import { vscode } from '../vscodeApi';

interface Message {
  role: 'user' | 'assistant' | 'error';
  content: string;
  timestamp: number;
}

interface ChatPanelProps {
  agentId: number;
  agentName: string;
  provider: string;
  currentSkill?: string;
  onClose: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ 
  agentId, 
  agentName, 
  provider, 
  currentSkill, 
  onClose 
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Listen for response messages from extension host
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const message = event.data;
      if (message.agentId !== agentId) return;

      switch (message.type) {
        case 'chatResponse':
          setMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: message.content,
              timestamp: Date.now(),
            },
          ]);
          setLoading(false);
          break;
        case 'chatError':
          setMessages((prev) => [
            ...prev,
            {
              role: 'error',
              content: `Error: ${message.error}`,
              timestamp: Date.now(),
            },
          ]);
          setLoading(false);
          break;
        case 'chatChunk':
          // Optional: handle streaming UI if needed
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [agentId]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setLoading(true);

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userMessage, timestamp: Date.now() },
    ]);

    // Send message to extension host
    vscode.postMessage({
      type: 'sendChatMessage',
      agentId,
      message: userMessage
    });
  };

  return (
    <div className="chat-panel" style={{
      position: 'absolute',
      right: 16,
      top: 16,
      bottom: 80,
      width: 320,
      background: 'var(--vscode-sideBar-background)',
      border: '1px solid var(--vscode-panel-border)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 100,
      boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
      fontFamily: 'var(--vscode-font-family)',
    }}>
      <div className="chat-header" style={{
        padding: '12px',
        borderBottom: '1px solid var(--vscode-panel-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'var(--vscode-editor-background)'
      }}>
        <div className="chat-header-info">
          <h3 style={{ margin: 0, fontSize: '14px' }}>{agentName}</h3>
          <span style={{ fontSize: '10px', opacity: 0.7 }}>{provider}</span>
        </div>
        <button 
            onClick={onClose}
            style={{
                background: 'none',
                border: 'none',
                color: 'var(--vscode-foreground)',
                cursor: 'pointer',
                fontSize: '18px'
            }}
        >×</button>
      </div>

      <div className="chat-messages" style={{
        flex: 1,
        overflowY: 'auto',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {messages.length === 0 && (
          <div className="chat-welcome" style={{ textAlign: 'center', marginTop: '20px', opacity: 0.6 }}>
            <p>Start chatting with {agentName}</p>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '90%',
                padding: '8px 12px',
                borderRadius: '4px',
                fontSize: '13px',
                background: msg.role === 'user' ? 'var(--vscode-button-background)' : 'var(--vscode-editor-background)',
                color: msg.role === 'user' ? 'var(--vscode-button-foreground)' : 'var(--vscode-foreground)',
                border: msg.role === 'assistant' ? '1px solid var(--vscode-panel-border)' : 'none',
                whiteSpace: 'pre-wrap'
            }}
          >
            {msg.content}
          </div>
        ))}

        {loading && (
          <div style={{ alignSelf: 'flex-start', padding: '8px 12px', opacity: 0.6, fontSize: '13px' }}>
            {currentSkill ? (
                <div className="skill-indicator">
                  <span className="skill-icon">🐉</span>
                  <span className="skill-name"> {currentSkill}...</span>
                </div>
              ) : "Thinking..."}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form 
        onSubmit={handleSend}
        style={{
            padding: '12px',
            borderTop: '1px solid var(--vscode-panel-border)',
            display: 'flex',
            gap: '8px'
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          disabled={loading}
          style={{
              flex: 1,
              background: 'var(--vscode-input-background)',
              color: 'var(--vscode-input-foreground)',
              border: '1px solid var(--vscode-input-border)',
              padding: '4px 8px',
              outline: 'none'
          }}
        />
        <button 
            type="submit" 
            disabled={loading || !input.trim()}
            style={{
                background: 'var(--vscode-button-background)',
                color: 'var(--vscode-button-foreground)',
                border: 'none',
                padding: '4px 12px',
                cursor: 'pointer'
            }}
        >
          Send
        </button>
      </form>
    </div>
  );
};
