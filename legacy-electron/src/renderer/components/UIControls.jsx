import React from 'react';

export const UIControls = ({ onAddAgent, onSettings }) => {
  return (
    <div className="ui-controls">
      <button className="btn btn-primary" onClick={onAddAgent}>
        + Add Agent
      </button>
      <button className="btn btn-secondary" onClick={onSettings}>
        ⚙️ Settings
      </button>
      
      <div className="controls-help">
        <span>🖱️ Drag to pan</span>
        <span>🔍 Scroll to zoom</span>
        <span>👆 Click agent to select</span>
      </div>
    </div>
  );
};
