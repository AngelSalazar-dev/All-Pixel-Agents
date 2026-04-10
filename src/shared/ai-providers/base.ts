/**
 * Base AI Provider Interface
 * All AI providers must implement this interface
 */
export class BaseAIProvider {
  config: any;
  onEvent: (event: any) => void;

  constructor(config: any) {
    if (new.target === BaseAIProvider) {
      throw new Error('BaseAIProvider is abstract and cannot be instantiated');
    }
    this.config = config;
    this.onEvent = config.onEvent || (() => {});
  }

  /**
   * Send a message to the AI and get a response
   * @param {string} message - The user message
   * @param {Array} history - Conversation history (optional)
   * @returns {Promise<any>} - Response with content and metadata
   */
  async sendMessage(message: string, history: any[] = []): Promise<any> {
    throw new Error('sendMessage method must be implemented');
  }

  /**
   * Stream responses in real-time
   * @param {string} message - The user message
   * @param {Array} history - Conversation history (optional)
   * @returns {AsyncGenerator<any>} - Stream of response chunks
   */
  async *streamMessage(message: string, history: any[] = []): AsyncGenerator<any> {
    throw new Error('streamMessage method must be implemented');
  }

  /**
   * Get available models for this provider
   * @returns {Array<string>} - List of model identifiers
   */
  getAvailableModels() {
    throw new Error('getAvailableModels method must be implemented');
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    // Override if needed
  }

  /**
   * Get provider name
   * @returns {string}
   */
  getProviderName() {
    throw new Error('getProviderName method must be implemented');
  }
}
