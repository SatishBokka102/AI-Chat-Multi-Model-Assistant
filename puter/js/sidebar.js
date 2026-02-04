/**
 * Sidebar Module
 * Handles sidebar and conversation list management
 */

const Sidebar = {
    searchQuery: '',

    /**
     * Initialize sidebar
     */
    init() {
        this.setupEventListeners();
        this.renderConversations();
    },

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Sidebar toggle - only toggle sidebar visibility, not anything else
        UI.elements.sidebarToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            UI.toggleSidebar();
        });

        // New chat button
        UI.elements.newChatBtn.addEventListener('click', () => {
            Chat.newChat();
        });

        // Modal close
        UI.elements.modalClose.addEventListener('click', () => {
            UI.hideModal();
        });

        // Close modal on overlay click
        UI.elements.modalOverlay.addEventListener('click', (e) => {
            if (e.target === UI.elements.modalOverlay) {
                UI.hideModal();
            }
        });

        // Close modal on Escape key (but NOT sidebar)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !UI.elements.modalOverlay.classList.contains('hidden')) {
                UI.hideModal();
            }
        });

        // Search input
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value;
                this.renderConversations();
            });

            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    e.stopPropagation();
                    searchInput.value = '';
                    this.searchQuery = '';
                    this.renderConversations();
                    searchInput.blur();
                }
            });
        }
    },

    /**
     * Render conversation list with grouping
     */
    renderConversations() {
        const list = UI.elements.conversationList;
        const currentId = AppState.get('currentConversationId');

        list.innerHTML = '';

        // Get conversations (filtered by search if active)
        let conversations;
        if (this.searchQuery.trim()) {
            conversations = Storage.searchConversations(this.searchQuery);
            // Show flat list for search results
            this.renderFlatList(list, conversations, currentId);
        } else {
            // Show grouped list
            const groups = Storage.getGroupedConversations();
            this.renderGroupedList(list, groups, currentId);
        }
    },

    /**
     * Render flat list (for search results)
     */
    renderFlatList(container, conversations, currentId) {
        if (conversations.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'search-empty';
            empty.textContent = this.searchQuery ? 'No matches found' : 'No conversations yet';
            container.appendChild(empty);
            return;
        }

        conversations.forEach(conv => {
            const item = this.createConversationItem(conv, conv.id === currentId);
            container.appendChild(item);
        });
    },

    /**
     * Render grouped list
     */
    renderGroupedList(container, groups, currentId) {
        const groupLabels = {
            today: 'Today',
            yesterday: 'Yesterday',
            lastWeek: 'Previous 7 Days',
            lastMonth: 'Previous 30 Days',
            older: 'Older'
        };

        let hasAny = false;

        Object.entries(groups).forEach(([key, convs]) => {
            if (convs.length === 0) return;

            hasAny = true;

            // Create group header
            const header = document.createElement('div');
            header.className = 'conversation-group-header';
            header.textContent = groupLabels[key];
            container.appendChild(header);

            // Create items
            convs.forEach(conv => {
                const item = this.createConversationItem(conv, conv.id === currentId);
                container.appendChild(item);
            });
        });

        if (!hasAny) {
            const empty = document.createElement('div');
            empty.className = 'search-empty';
            empty.textContent = 'No conversations yet';
            container.appendChild(empty);
        }
    },

    /**
     * Create a conversation item element
     */
    createConversationItem(conversation, isActive) {
        const item = document.createElement('div');
        item.className = `conversation-item${isActive ? ' active' : ''}`;
        item.dataset.id = conversation.id;

        item.innerHTML = `
            <div class="conversation-content">
                <div class="conversation-title">${this.escapeHtml(conversation.title)}</div>
                <div class="conversation-meta">
                    <span class="conversation-model">${conversation.model || 'Unknown'}</span>
                    <span class="conversation-date">${UI.formatDate(conversation.updatedAt)}</span>
                </div>
            </div>
            <div class="conversation-actions">
                <button class="rename-btn" title="Rename">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                </button>
                <button class="delete-btn" title="Delete">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                </button>
            </div>
        `;

        // Click to load conversation
        const content = item.querySelector('.conversation-content');
        content.addEventListener('click', () => {
            Chat.loadConversation(conversation.id);
        });

        // Rename button
        const renameBtn = item.querySelector('.rename-btn');
        renameBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.showRenameModal(conversation.id, conversation.title);
        });

        // Delete button
        const deleteBtn = item.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.showDeleteModal(conversation.id);
        });

        return item;
    },

    /**
     * Highlight active conversation
     */
    highlightConversation(conversationId) {
        const items = document.querySelectorAll('.conversation-item');
        items.forEach(item => {
            item.classList.toggle('active', item.dataset.id === conversationId);
        });
    },

    /**
     * Show rename modal
     */
    showRenameModal(conversationId, currentTitle) {
        const bodyContent = `
            <input type="text" class="modal-input" id="rename-input" value="${this.escapeHtml(currentTitle)}" placeholder="Conversation name">
        `;

        const footerContent = `
            <button class="btn-secondary" onclick="UI.hideModal()">Cancel</button>
            <button class="btn-primary" id="rename-confirm">Rename</button>
        `;

        UI.showModal('Rename Conversation', bodyContent, footerContent);

        // Focus input
        const input = document.getElementById('rename-input');
        input.select();

        // Enter to confirm
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.confirmRename(conversationId);
            }
        });

        // Confirm button
        document.getElementById('rename-confirm').addEventListener('click', () => {
            this.confirmRename(conversationId);
        });
    },

    /**
     * Confirm rename
     */
    confirmRename(conversationId) {
        const input = document.getElementById('rename-input');
        const newTitle = input.value.trim();

        if (newTitle) {
            Storage.renameConversation(conversationId, newTitle);
            this.renderConversations();
            UI.hideModal();
            UI.showToast('Conversation renamed', 'success');
        }
    },

    /**
     * Show delete confirmation modal
     */
    showDeleteModal(conversationId) {
        const bodyContent = `
            <p>Are you sure you want to delete this conversation? This action cannot be undone.</p>
        `;

        const footerContent = `
            <button class="btn-secondary" onclick="UI.hideModal()">Cancel</button>
            <button class="btn-danger" id="delete-confirm">Delete</button>
        `;

        UI.showModal('Delete Conversation', bodyContent, footerContent);

        // Confirm button
        document.getElementById('delete-confirm').addEventListener('click', () => {
            this.confirmDelete(conversationId);
        });
    },

    /**
     * Confirm delete
     */
    confirmDelete(conversationId) {
        const currentId = AppState.get('currentConversationId');

        Storage.deleteConversation(conversationId);
        this.renderConversations();

        // If deleted current conversation, clear the chat
        if (currentId === conversationId) {
            Chat.newChat();
        }

        UI.hideModal();
        UI.showToast('Conversation deleted', 'success');
    },

    /**
     * Escape HTML for safe rendering
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

// Make it globally available
window.Sidebar = Sidebar;
