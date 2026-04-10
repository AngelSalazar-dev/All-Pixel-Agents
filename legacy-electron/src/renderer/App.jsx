import React, { useEffect, useState } from 'react';
import { useAgentStore } from './store/agent-store';
import { Office } from './components/Office';
import { UIControls } from './components/UIControls';
import { AgentModal } from './components/AgentModal';

function App() {
  const { agents, init, loadWorkspace } = useAgentStore();
  const [showModal, setShowModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    init();
    loadWorkspace();
    
    // Listen for agent events from main process
    const cleanup = window.electronAPI?.onAgentEvent((event) => {
      useAgentStore.getState().handleAgentEvent(event);
    });
    
    return () => cleanup?.();
  }, [init, loadWorkspace]);

  return (
    <div className="app">
      <Office agents={agents} />
      <UIControls 
        onAddAgent={() => setShowModal(true)}
        onSettings={() => setShowSettings(true)}
      />
      
      {showModal && (
        <AgentModal 
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}

export default App;
