/**
 * Main Application Entry Point
 * Initializes all modules and starts the app
 */

const App = {
    /**
     * Get conversation ID from URL hash
     * Supports formats: #c/uuid or #uuid or legacy #conv_xxx
     */
    getConversationIdFromURL() {
        const hash = window.location.hash.slice(1); // Remove '#'
        if (!hash) return null;

        // ChatGPT style: #c/uuid
        if (hash.startsWith('c/')) {
            return hash.slice(2);
        }

        // Legacy format: #conv_xxx or direct UUID
        if (hash.startsWith('conv_') || this.isValidUUID(hash)) {
            return hash;
        }

        return null;
    },

    /**
     * Check if string is a valid UUID format
     */
    isValidUUID(str) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        return uuidRegex.test(str);
    },

    /**
     * Update URL hash with conversation ID (ChatGPT style: #c/uuid)
     */
    updateURLWithConversationId(conversationId) {
        if (conversationId) {
            window.history.pushState(null, '', `#c/${conversationId}`);
        }
    },

    /**
     * Clear conversation from URL
     */
    clearConversationFromURL() {
        window.history.pushState(null, '', window.location.pathname);
    },

    /**
     * Initialize the application
     */
    async init() {
        console.log('Initializing AI Chat Application...');

        try {
            // Initialize state from localStorage
            AppState.init();

            // Initialize UI elements cache
            UI.init();

            // Initialize theme
            Theme.init();

            // Load conversations from storage
            const conversations = Storage.loadConversations();
            AppState.set({ conversations });

            // Initialize modules
            Chat.init();
            Sidebar.init();
            Voice.init();
            Images.init();

            // Setup keyboard shortcuts
            this.setupKeyboardShortcuts();

            // Setup offline detection
            this.setupOfflineDetection();

            // Setup character counter
            this.setupCharCounter();

            // Setup hash navigation for URL persistence
            this.setupHashNavigation();

            // Load AI models
            await this.loadModels();

            // Setup model selector
            this.setupModelSelector();

            // Check for Puter.js
            this.checkPuterSDK();

            // Restore conversation from URL or last session
            this.restoreConversationFromURL(conversations);

            console.log('Application initialized successfully!');

        } catch (error) {
            console.error('Failed to initialize application:', error);
            UI.showToast('Failed to initialize app. Please refresh the page.', 'error');
        }
    },

    /**
     * Setup keyboard shortcuts
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + N: New chat
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                Chat.newChat();
                UI.showToast('New chat started', 'info', 1500);
            }

            // Ctrl/Cmd + K: Focus search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                const searchInput = document.getElementById('search-input');
                if (searchInput) {
                    searchInput.focus();
                    searchInput.select();
                }
            }

            // Ctrl/Cmd + /: Show shortcuts help
            if ((e.ctrlKey || e.metaKey) && e.key === '/') {
                e.preventDefault();
                this.showShortcutsHelp();
            }

            // Escape: Close modal or clear search
            if (e.key === 'Escape') {
                // Modal close is handled in sidebar.js
                // Clear search if active
                const searchInput = document.getElementById('search-input');
                if (document.activeElement === searchInput) {
                    searchInput.value = '';
                    Sidebar.searchQuery = '';
                    Sidebar.renderConversations();
                    searchInput.blur();
                }
            }

            // Ctrl/Cmd + B: Toggle sidebar
            if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
                e.preventDefault();
                UI.toggleSidebar();
            }
        });
    },

    /**
     * Show keyboard shortcuts help
     */
    showShortcutsHelp() {
        const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
        const mod = isMac ? '⌘' : 'Ctrl';

        const bodyContent = `
            <div class="shortcuts-list">
                <div class="shortcut-item">
                    <kbd>${mod} + N</kbd>
                    <span>New chat</span>
                </div>
                <div class="shortcut-item">
                    <kbd>${mod} + K</kbd>
                    <span>Search conversations</span>
                </div>
                <div class="shortcut-item">
                    <kbd>${mod} + B</kbd>
                    <span>Toggle sidebar</span>
                </div>
                <div class="shortcut-item">
                    <kbd>${mod} + /</kbd>
                    <span>Show shortcuts</span>
                </div>
                <div class="shortcut-item">
                    <kbd>Esc</kbd>
                    <span>Close modal / Clear search</span>
                </div>
                <div class="shortcut-item">
                    <kbd>Enter</kbd>
                    <span>Send message</span>
                </div>
                <div class="shortcut-item">
                    <kbd>Shift + Enter</kbd>
                    <span>New line</span>
                </div>
            </div>
        `;

        const footerContent = `
            <button class="btn-primary" onclick="UI.hideModal()">Got it</button>
        `;

        UI.showModal('Keyboard Shortcuts', bodyContent, footerContent);
    },

    /**
     * Setup offline/online detection
     */
    setupOfflineDetection() {
        const updateOnlineStatus = () => {
            if (navigator.onLine) {
                UI.hideOfflineBanner();
            } else {
                UI.showOfflineBanner();
            }
        };

        window.addEventListener('online', updateOnlineStatus);
        window.addEventListener('offline', updateOnlineStatus);

        // Check initial status
        updateOnlineStatus();
    },

    /**
     * Setup character counter
     */
    setupCharCounter() {
        const input = UI.elements.messageInput;
        const counter = UI.elements.charCounter;

        if (!input || !counter) return;

        const updateCounter = () => {
            const length = input.value.length;
            counter.textContent = length;

            // Add warning/danger classes based on length
            counter.classList.remove('warning', 'danger');
            if (length > 3000) {
                counter.classList.add('danger');
            } else if (length > 2000) {
                counter.classList.add('warning');
            }
        };

        input.addEventListener('input', updateCounter);
        updateCounter(); // Initial update
    },

    /**
     * Load available AI models
     */
    async loadModels() {
        try {
            const models = await AI.loadModels();
            UI.populateModels(models);
        } catch (error) {
            console.error('Failed to load models:', error);
            UI.showToast('Failed to load AI models', 'error');
        }
    },

    /**
     * Setup model selector
     */
    setupModelSelector() {
        const selector = UI.elements.modelSelector;
        if (!selector) return;

        selector.addEventListener('change', (e) => {
            const model = e.target.value;
            AppState.set({ selectedModel: model });

            // Update current conversation's model if exists
            const currentConv = AppState.getCurrentConversation();
            if (currentConv) {
                Storage.updateConversation(currentConv.id, { model });
                Sidebar.renderConversations();
            }
        });
    },

    /**
     * Check if Puter.js SDK is loaded
     */
    checkPuterSDK() {
        if (typeof puter === 'undefined') {
            console.warn('Puter.js SDK not loaded. Some features may not work.');
            UI.showToast('Puter.js SDK not loaded. Please check your internet connection.', 'warning');
            return false;
        }
        return true;
    },

    /**
     * Setup hash navigation for URL persistence
     */
    setupHashNavigation() {
        window.addEventListener('hashchange', () => {
            const conversationId = this.getConversationIdFromURL();
            const currentId = AppState.get('currentConversationId');

            if (conversationId && conversationId !== currentId) {
                const conversations = Storage.loadConversations();
                if (conversations[conversationId]) {
                    Chat.loadConversation(conversationId, false); // false = don't update URL again
                }
            } else if (!conversationId && currentId) {
                Chat.newChat(false); // false = don't update URL again
            }
        });
    },

    /**
     * Restore conversation from URL hash or last session
     */
    restoreConversationFromURL(conversations) {
        // First check URL for conversation ID
        const urlConversationId = this.getConversationIdFromURL();

        if (urlConversationId && conversations[urlConversationId]) {
            // Load conversation from URL
            Chat.loadConversation(urlConversationId, false);
            return;
        }

        // Fallback to last viewed conversation
        const lastId = AppState.get('lastConversationId');
        if (lastId && conversations[lastId]) {
            Chat.loadConversation(lastId);
            return;
        }

        // No conversation to restore - show empty state
        UI.showEmptyState();
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// Make it globally available
window.App = App;
