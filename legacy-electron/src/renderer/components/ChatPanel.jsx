import React, { useState, useRef, useEffect } from 'react';
import { useAgentStore } from '../store/agent-store';

export const ChatPanel = ({ agentId, onClose }) => {
  const { agents, sendMessage } = useAgentStore();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const agent = agents.find((a) => a.id === agentId);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setLoading(true);

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userMessage, timestamp: Date.now() },
    ]);

    try {
      const response = await sendMessage(agentId, userMessage);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.content,
          timestamp: Date.now(),
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'error',
          content: `Error: ${error.message}`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!agent) {
    return null;
  }

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="chat-header-info">
          <h3>{agent.name}</h3>
          <span className="chat-provider-badge">{agent.provider}</span>
        </div>
        <button className="btn-close" onClick={onClose}>×</button>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-welcome">
            <p>Start chatting with {agent.name}</p>
            <p className="chat-hint">Powered by {agent.provider}</p>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            className={`chat-message ${msg.role}`}
          >
            <div className="message-role">{msg.role}</div>
            <div className="message-content">{msg.content}</div>
          </div>
        ))}

        {loading && (
          <div className="chat-message assistant">
            <div className="message-role">assistant</div>
            <div className="message-content typing">
              {agent.currentSkill ? (
                <div className="skill-indicator">
                  <span className="skill-icon">🐉</span>
                  <span className="skill-name">Using Skill: {agent.currentSkill}</span>
                  {agent.skillInput && (
                    <div className="skill-args">
                      <code>{JSON.stringify(agent.skillInput)}</code>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <span className="typing-dot">.</span>
                  <span className="typing-dot">.</span>
                  <span className="typing-dot">.</span>
                </>
              )}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSend}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          disabled={loading}
          className="chat-input"
        />
        <button type="submit" disabled={loading || !input.trim()} className="btn-send">
          Send
        </button>
      </form>
    </div>
  );
};
