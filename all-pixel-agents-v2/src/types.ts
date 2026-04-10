/**
 * Core type definitions for All Pixel Agents
 */

export interface Agent {
  id: string;
  name: string;
  provider: string;
  model: string;
  position: Position;
  state: AgentState;
  runtimeType: RuntimeType;
  createdAt: number;
  terminalId?: string;
  sessionId?: string;
}

export interface Position {
  x: number;
  y: number;
}

export type AgentState = 
  | 'idle'
  | 'working'
  | 'reading'
  | 'waiting'
  | 'thinking'
  | 'error'
  | 'completed'
  | 'walking';

export type RuntimeType = 
  | 'opencode'        // OpenCode CLI integration
  | 'jsonl'           // Log-based observation
  | 'direct-api';     // Direct AI API calls

export interface AgentConfig {
  name: string;
  provider: string;
  apiKey: string;
  model: string;
  runtimeType: RuntimeType;
  position?: Position;
  workspacePath?: string;
}

export interface AIProviderConfig {
  apiKey: string;
  model: string;
  baseURL?: string;
  onEvent?: (event: ProviderEvent) => void;
}

export interface ProviderEvent {
  type: 'thinking' | 'response' | 'error' | 'stream-chunk' | 'stream-done';
  provider: string;
  content?: string;
  error?: string;
  response?: any;
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AIResponse {
  content: string;
  provider: string;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// Runtime Adapter types
export interface RuntimeEvent {
  type: 'session-started' | 'session-ended' | 'tool-use' | 'waiting' | 'error' | 'completed';
  agentId: string;
  data?: any;
  timestamp: number;
}

// Office Layout types
export interface OfficeLayout {
  gridSize: number;
  tiles: Tile[][];
  furniture: Furniture[];
  agents: AgentPosition[];
}

export interface Tile {
  x: number;
  y: number;
  type: 'floor' | 'wall' | 'desk' | 'empty';
}

export interface Furniture {
  id: string;
  type: string;
  x: number;
  y: number;
  rotation: number;
}

export interface AgentPosition {
  agentId: string;
  x: number;
  y: number;
  deskIndex?: number;
}

// Webview message types
export interface WebviewMessage {
  command: string;
  agentId?: string;
  data?: any;
  message?: string;
}

// Game Engine types
export interface CharacterState {
  agentId: string;
  position: Position;
  targetPosition?: Position;
  state: AgentState;
  sprite: string;
  animationFrame: number;
  path?: Position[];
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}
