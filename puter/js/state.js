/**
 * Global State Management
 * Manages application state with a simple observable pattern
 */

const AppState = {
    // Current state
    _state: {
        // Conversations
        conversations: {},
        currentConversationId: null,
        lastConversationId: null,

        // Model selection
        selectedModel: 'gpt-4o-mini',
        availableModels: [],

        // UI state
        theme: 'dark',
        sidebarOpen: true,
        isStreaming: false,
        isImageMode: false,

        // Voice state
        isRecording: false
    },

    // Subscribers for state changes
    _subscribers: [],

    /**
     * Get current state
     */
    get(key) {
        if (key) {
            return this._state[key];
        }
        return { ...this._state };
    },

    /**
     * Update state
     */
    set(updates) {
        const oldState = { ...this._state };
        this._state = { ...this._state, ...updates };

        // Notify subscribers
        this._subscribers.forEach(callback => {
            callback(this._state, oldState);
        });

        // Persist relevant state to localStorage
        this._persist();
    },

    /**
     * Subscribe to state changes
     */
    subscribe(callback) {
        this._subscribers.push(callback);
        return () => {
            this._subscribers = this._subscribers.filter(cb => cb !== callback);
        };
    },

    /**
     * Initialize state from localStorage
     */
    init() {
        const savedState = localStorage.getItem('ai-chat-state');
        if (savedState) {
            try {
                const parsed = JSON.parse(savedState);
                this._state = {
                    ...this._state,
                    theme: parsed.theme || 'dark',
                    selectedModel: parsed.selectedModel || 'gpt-4o-mini',
                    sidebarOpen: parsed.sidebarOpen !== false,
                    lastConversationId: parsed.lastConversationId || null
                };
            } catch (e) {
                console.error('Failed to parse saved state:', e);
            }
        }
    },

    /**
     * Persist state to localStorage
     */
    _persist() {
        const toSave = {
            theme: this._state.theme,
            selectedModel: this._state.selectedModel,
            sidebarOpen: this._state.sidebarOpen,
            lastConversationId: this._state.lastConversationId || this._state.currentConversationId
        };
        localStorage.setItem('ai-chat-state', JSON.stringify(toSave));
    },

    /**
     * Get current conversation
     */
    getCurrentConversation() {
        const id = this._state.currentConversationId;
        return id ? this._state.conversations[id] : null;
    },

    /**
     * Set current conversation
     */
    setCurrentConversation(id) {
        this.set({ currentConversationId: id });
    }
};

// Make it globally available
window.AppState = AppState;
