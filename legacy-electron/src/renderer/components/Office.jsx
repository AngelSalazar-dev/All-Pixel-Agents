import React, { useState, useRef, useCallback } from 'react';
import { PixelAgent } from './PixelAgent';

export const Office = ({ agents }) => {
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedAgent, setSelectedAgent] = useState(null);
  const officeRef = useRef(null);

  const handleMouseDown = useCallback((e) => {
    if (e.button === 0) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - camera.x, y: e.clientY - camera.y });
    }
  }, [camera]);

  const handleMouseMove = useCallback((e) => {
    if (isDragging) {
      setCamera(prev => ({
        ...prev,
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      }));
    }
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setCamera(prev => ({
      ...prev,
      zoom: Math.max(0.5, Math.min(2, prev.zoom + delta)),
    }));
  }, []);

  const handleAgentClick = (agentId) => {
    setSelectedAgent(agentId);
  };

  return (
    <div
      ref={officeRef}
      className="office"
      style={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        position: 'relative',
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      {/* Office background */}
      <div
        className="office-grid"
        style={{
          transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
          transformOrigin: '0 0',
          width: '2000px',
          height: '2000px',
          position: 'absolute',
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px',
        }}
      >
        {/* Desks/Positions */}
        {agents.map((agent) => (
          <PixelAgent
            key={agent.id}
            agent={agent}
            isSelected={selectedAgent === agent.id}
            onClick={handleAgentClick}
          />
        ))}
      </div>

      {/* Camera controls info */}
      <div className="camera-info">
        <span>Zoom: {Math.round(camera.zoom * 100)}%</span>
        <span>Position: ({Math.round(camera.x)}, {Math.round(camera.y)})</span>
      </div>
    </div>
  );
};
