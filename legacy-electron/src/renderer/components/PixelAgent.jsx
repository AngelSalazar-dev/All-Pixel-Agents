import React, { useRef, useEffect } from 'react';
import { PROVIDER_SPRITES, DEFAULT_SPRITE, COLOR_HEX } from '../utils/sprites';

const PIXEL_SIZE = 4;

export const PixelAgent = ({ agent, isSelected, onClick }) => {
  const canvasRef = useRef(null);
  const { id, name, provider, state, position } = agent;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const sprites = PROVIDER_SPRITES[provider] || DEFAULT_SPRITE;
    const sprite = sprites[state] || sprites.idle || sprites;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw sprite
    if (Array.isArray(sprite)) {
      sprite.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const colorIndex = parseInt(row[x]);
          const color = COLOR_HEX[colorIndex];
          
          if (color && color !== 'transparent') {
            ctx.fillStyle = color;
            ctx.fillRect(
              x * PIXEL_SIZE,
              y * PIXEL_SIZE,
              PIXEL_SIZE,
              PIXEL_SIZE
            );
          }
        }
      });
    }

    // Draw name tag
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(name, canvas.width / 2, canvas.height + 12);

    // Draw provider badge
    ctx.fillStyle = '#0f3460';
    ctx.fillRect(0, 0, 30, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '7px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(provider.toUpperCase(), 2, 8);

  }, [provider, state, name]);

  const handleClick = () => {
    onClick?.(id);
  };

  return (
    <div
      className={`pixel-agent ${isSelected ? 'selected' : ''}`}
      style={{
        position: 'absolute',
        left: position.x,
        top: position.y,
        cursor: 'pointer',
        transition: 'all 0.3s ease',
      }}
      onClick={handleClick}
    >
      <canvas
        ref={canvasRef}
        width={16 * PIXEL_SIZE}
        height={16 * PIXEL_SIZE + 16}
        className="pixelated"
      />
      {state === 'working' && (
        <div className="typing-indicator">
          {agent.currentSkill ? (
            <span className="skill-badge" title={`Using skill: ${agent.currentSkill}`}>🐉</span>
          ) : (
            <>
              <span className="typing-dot">.</span>
              <span className="typing-dot">.</span>
              <span className="typing-dot">.</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
