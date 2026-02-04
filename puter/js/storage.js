/**
 * Storage Module
 * Handles localStorage operations for conversations
 */

const Storage = {
    STORAGE_KEY: 'ai-chat-conversations',
    QUOTA_WARNING_THRESHOLD: 0.8, // Warn at 80% capacity

    /**
     * Load all conversations from localStorage
     */
    loadConversations() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            return data ? JSON.parse(data) : {};
        } catch (e) {
            console.error('Failed to load conversations:', e);
            return {};
        }
    },

    /**
     * Save all conversations to localStorage
     */
    saveConversations(conversations) {
        try {
            const data = JSON.stringify(conversations);
            localStorage.setItem(this.STORAGE_KEY, data);

            // Check storage quota after save
            this.checkStorageQuota();
        } catch (e) {
            if (e.name === 'QuotaExceededError') {
                UI.showToast('Storage is full. Please delete some conversations.', 'error');
            }
            console.error('Failed to save conversations:', e);
        }
    },

    /**
     * Check storage quota and warn if near limit
     */
    checkStorageQuota() {
        try {
            let totalSize = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    totalSize += localStorage.getItem(key).length * 2; // UTF-16 = 2 bytes per char
                }
            }

            // Approximate localStorage limit (5MB)
            const maxSize = 5 * 1024 * 1024;
            const usagePercent = totalSize / maxSize;

            if (usagePercent >= this.QUOTA_WARNING_THRESHOLD) {
                const percentUsed = Math.round(usagePercent * 100);
                UI.showToast(`Storage ${percentUsed}% full. Consider deleting old chats.`, 'warning');
            }

            return { totalSize, maxSize, usagePercent };
        } catch (e) {
            console.error('Failed to check storage quota:', e);
            return null;
        }
    },

    /**
     * Get storage usage info
     */
    getStorageInfo() {
        return this.checkStorageQuota();
    },

    /**
     * Create a new conversation
     */
    createConversation(model) {
        const id = this.generateId();
        const conversation = {
            id,
            title: 'New Chat',
            model: model || AppState.get('selectedModel'),
            messages: [],
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        const conversations = this.loadConversations();
        conversations[id] = conversation;
        this.saveConversations(conversations);

        // Update state
        AppState.set({
            conversations,
            currentConversationId: id
        });

        return conversation;
    },

    /**
     * Update a conversation
     */
    updateConversation(id, updates) {
        const conversations = this.loadConversations();
        if (conversations[id]) {
            conversations[id] = {
                ...conversations[id],
                ...updates,
                updatedAt: Date.now()
            };
            this.saveConversations(conversations);

            // Update state
            AppState.set({ conversations });
        }
    },

    /**
     * Delete a conversation
     */
    deleteConversation(id) {
        const conversations = this.loadConversations();
        delete conversations[id];
        this.saveConversations(conversations);

        // Update state
        const currentId = AppState.get('currentConversationId');
        AppState.set({
            conversations,
            currentConversationId: currentId === id ? null : currentId
        });
    },

    /**
     * Rename a conversation
     */
    renameConversation(id, newTitle) {
        this.updateConversation(id, { title: newTitle });
    },

    /**
     * Add message to conversation
     */
    addMessage(conversationId, message) {
        const conversations = this.loadConversations();
        if (conversations[conversationId]) {
            conversations[conversationId].messages.push(message);
            conversations[conversationId].updatedAt = Date.now();

            // Auto-generate title from first user message
            if (conversations[conversationId].messages.length === 1 && message.role === 'user') {
                conversations[conversationId].title = this.generateTitle(message.content);
            }

            this.saveConversations(conversations);
            AppState.set({ conversations });
        }
    },

    /**
     * Update last message in conversation (for streaming)
     */
    updateLastMessage(conversationId, content) {
        const conversations = this.loadConversations();
        if (conversations[conversationId]) {
            const messages = conversations[conversationId].messages;
            if (messages.length > 0) {
                messages[messages.length - 1].content = content;
                this.saveConversations(conversations);
                AppState.set({ conversations });
            }
        }
    },

    /**
     * Generate a UUID v4 style ID (ChatGPT-like)
     */
    generateId() {
        // Generate UUID v4 format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    },

    /**
     * Generate title from first message
     */
    generateTitle(content) {
        const maxLength = 40;
        const cleaned = content.replace(/\n/g, ' ').trim();
        if (cleaned.length <= maxLength) {
            return cleaned;
        }
        return cleaned.substring(0, maxLength) + '...';
    },

    /**
     * Get sorted conversations (most recent first)
     */
    getSortedConversations() {
        const conversations = this.loadConversations();
        return Object.values(conversations).sort((a, b) => b.updatedAt - a.updatedAt);
    },

    /**
     * Search conversations by query
     */
    searchConversations(query) {
        const conversations = this.getSortedConversations();
        const lowerQuery = query.toLowerCase().trim();

        if (!lowerQuery) return conversations;

        return conversations.filter(conv =>
            conv.title.toLowerCase().includes(lowerQuery) ||
            conv.messages.some(m =>
                m.content.toLowerCase().includes(lowerQuery)
            )
        );
    },

    /**
     * Get conversations grouped by date
     */
    getGroupedConversations(conversations = null) {
        const convs = conversations || this.getSortedConversations();
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const lastMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

        const groups = {
            today: [],
            yesterday: [],
            lastWeek: [],
            lastMonth: [],
            older: []
        };

        convs.forEach(conv => {
            const convDate = new Date(conv.updatedAt);
            if (convDate >= today) {
                groups.today.push(conv);
            } else if (convDate >= yesterday) {
                groups.yesterday.push(conv);
            } else if (convDate >= lastWeek) {
                groups.lastWeek.push(conv);
            } else if (convDate >= lastMonth) {
                groups.lastMonth.push(conv);
            } else {
                groups.older.push(conv);
            }
        });

        return groups;
    }
};

// Make it globally available
window.Storage = Storage;
