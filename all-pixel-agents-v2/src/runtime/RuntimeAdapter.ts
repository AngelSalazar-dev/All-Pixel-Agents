/**
 * Runtime Adapter Interface
 * Abstracts the connection to different AI runtimes
 */

import { Agent, RuntimeEvent } from '../types';
import * as vscode from 'vscode';

export interface RuntimeAdapter {
  /**
   * Initialize the runtime
   */
  initialize(): Promise<void>;

  /**
   * Create a new agent session
   */
  createAgent(agent: Agent, workspacePath: string): Promise<void>;

  /**
   * Remove an agent session
   */
  removeAgent(agentId: string): Promise<void>;

  /**
   * Send a message to an agent
   */
  sendMessage(agentId: string, message: string): Promise<string>;

  /**
   * Start listening for events
   */
  startListening(eventHandler: (event: RuntimeEvent) => void): Promise<void>;

  /**
   * Stop listening for events
   */
  stopListening(): void;

  /**
   * Check if runtime is available
   */
  isAvailable(): Promise<boolean>;

  /**
   * Cleanup resources
   */
  dispose(): void;
}
