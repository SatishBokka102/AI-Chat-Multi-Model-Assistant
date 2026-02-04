/**
 * AI Module
 * Handles Puter.js AI API integration
 */

const AI = {
    // Abort controller for canceling requests
    currentController: null,

    // Retry configuration
    MAX_RETRIES: 3,
    RETRY_DELAY: 1000,

    /**
     * Load available models
     */
    async loadModels() {
        try {
            // Try to get models from Puter API
            if (typeof puter !== 'undefined' && puter.ai && puter.ai.listModels) {
                const models = await puter.ai.listModels();

                // Filter and format models
                const formattedModels = models.map(model => ({
                    id: model.id || model.name,
                    name: model.name || model.id,
                    provider: model.provider || this.getProviderFromId(model.id || model.name)
                }));

                AppState.set({ availableModels: formattedModels });
                return formattedModels;
            }
        } catch (error) {
            console.error('Failed to load models from API:', error);
        }

        // Fallback to common models
        const fallbackModels = [
            { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI' },
            { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI' },
            { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI' },
            { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', provider: 'Anthropic' },
            { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', provider: 'Anthropic' },
            { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', provider: 'Anthropic' },
            { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', provider: 'Google' },
            { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'Google' },
            { id: 'mistral-large-latest', name: 'Mistral Large', provider: 'Mistral' },
            { id: 'deepseek-chat', name: 'DeepSeek Chat', provider: 'DeepSeek' }
        ];

        AppState.set({ availableModels: fallbackModels });
        return fallbackModels;
    },

    /**
     * Get provider from model ID
     */
    getProviderFromId(modelId) {
        const id = modelId.toLowerCase();
        if (id.includes('gpt') || id.includes('openai')) return 'OpenAI';
        if (id.includes('claude') || id.includes('anthropic')) return 'Anthropic';
        if (id.includes('gemini') || id.includes('google')) return 'Google';
        if (id.includes('mistral')) return 'Mistral';
        if (id.includes('deepseek')) return 'DeepSeek';
        if (id.includes('llama')) return 'Meta';
        return 'Other';
    },

    /**
     * Send a chat message with streaming and retry logic
     */
    async chat(prompt, options = {}) {
        const selectedModel = options.model || AppState.get('selectedModel');
        const conversation = AppState.getCurrentConversation();

        // Build messages array for context
        let messages = [];
        if (conversation && conversation.messages) {
            messages = conversation.messages.map(msg => ({
                role: msg.role,
                content: msg.content
            }));
        }

        // Add the new message
        messages.push({
            role: 'user',
            content: prompt
        });

        // Create new abort controller
        this.currentController = new AbortController();

        return await this.chatWithRetry(messages, {
            model: selectedModel,
            stream: true,
            ...options
        });
    },

    /**
     * Chat with retry logic
     */
    async chatWithRetry(messages, options, retryCount = 0) {
        try {
            const response = await puter.ai.chat(messages, options);
            return response;
        } catch (error) {
            // Don't retry if aborted
            if (error.name === 'AbortError' || this.isAborted()) {
                throw new Error('Request was cancelled');
            }

            // Retry on network errors
            if (retryCount < this.MAX_RETRIES && this.isRetryableError(error)) {
                console.log(`Retrying... attempt ${retryCount + 1} of ${this.MAX_RETRIES}`);
                await this.delay(this.RETRY_DELAY * (retryCount + 1));
                return this.chatWithRetry(messages, options, retryCount + 1);
            }

            console.error('Chat error after retries:', error);
            throw error;
        }
    },

    /**
     * Check if error is retryable
     */
    isRetryableError(error) {
        const message = error.message?.toLowerCase() || '';
        return message.includes('network') ||
               message.includes('timeout') ||
               message.includes('fetch') ||
               message.includes('connection');
    },

    /**
     * Delay helper
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    /**
     * Stop current generation
     */
    stopGeneration() {
        if (this.currentController) {
            this.currentController.abort();
            this.currentController = null;
            AppState.set({ isStreaming: false });
            return true;
        }
        return false;
    },

    /**
     * Check if current request is aborted
     */
    isAborted() {
        return this.currentController?.signal?.aborted || false;
    },

    /**
     * Send a simple chat message (no streaming)
     */
    async chatSimple(prompt, options = {}) {
        const selectedModel = options.model || AppState.get('selectedModel');

        try {
            const response = await puter.ai.chat(prompt, {
                model: selectedModel,
                stream: false,
                ...options
            });

            return response;
        } catch (error) {
            console.error('Chat error:', error);
            throw error;
        }
    },

    /**
     * Handle streaming response
     */
    async handleStream(response, onChunk, onComplete, onError) {
        try {
            let fullText = '';

            // Handle async iterator (streaming response)
            if (response[Symbol.asyncIterator]) {
                for await (const chunk of response) {
                    // Check if aborted
                    if (this.isAborted()) {
                        onComplete(fullText + '\n\n[Generation stopped]');
                        return fullText;
                    }

                    const text = chunk?.text || chunk?.content || '';
                    if (text) {
                        fullText += text;
                        onChunk(text, fullText);
                    }
                }
            } else if (response.message) {
                // Non-streaming response
                fullText = response.message.content || response.message;
                onChunk(fullText, fullText);
            } else if (typeof response === 'string') {
                fullText = response;
                onChunk(fullText, fullText);
            }

            onComplete(fullText);
            return fullText;
        } catch (error) {
            // Handle abort error gracefully
            if (error.name === 'AbortError' || this.isAborted()) {
                onComplete('[Generation stopped]');
                return '[Generation stopped]';
            }
            console.error('Stream handling error:', error);
            onError(error);
            throw error;
        }
    },

    /**
     * Generate an image from text
     */
    async generateImage(prompt) {
        try {
            if (typeof puter !== 'undefined' && puter.ai && puter.ai.txt2img) {
                const result = await puter.ai.txt2img(prompt);
                return result;
            }
            throw new Error('Image generation not available');
        } catch (error) {
            console.error('Image generation error:', error);
            throw error;
        }
    }
};

// Make it globally available
window.AI = AI;
