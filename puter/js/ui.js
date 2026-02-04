/**
 * UI Module
 * Handles DOM manipulation and rendering
 */

const UI = {
    // DOM element cache
    elements: {},

    /**
     * Initialize UI elements cache
     */
    init() {
        this.elements = {
            app: document.querySelector('.app'),
            sidebar: document.getElementById('sidebar'),
            sidebarToggle: document.getElementById('sidebar-toggle'),
            conversationList: document.getElementById('conversation-list'),
            chatForm: document.getElementById('chat-form'),
            messageInput: document.getElementById('message-input'),
            sendBtn: document.getElementById('send-btn'),
            stopBtn: document.getElementById('stop-btn'),
            messagesContainer: document.getElementById('messages-container'),
            messages: document.getElementById('messages'),
            emptyState: document.getElementById('empty-state'),
            typingIndicator: document.getElementById('typing-indicator'),
            modelSelector: document.getElementById('model-selector'),
            newChatBtn: document.getElementById('new-chat-btn'),
            themeToggle: document.getElementById('theme-toggle'),
            modalOverlay: document.getElementById('modal-overlay'),
            modalTitle: document.getElementById('modal-title'),
            modalBody: document.getElementById('modal-body'),
            modalFooter: document.getElementById('modal-footer'),
            modalClose: document.getElementById('modal-close'),
            voiceBtn: document.getElementById('voice-btn'),
            imageModeBtn: document.getElementById('image-mode-btn'),
            modeIndicator: document.getElementById('mode-indicator'),
            toastContainer: document.getElementById('toast-container'),
            promptSuggestions: document.getElementById('prompt-suggestions'),
            charCounter: document.getElementById('char-counter'),
            offlineBanner: document.getElementById('offline-banner')
        };
    },

    /**
     * Render a message with actions (copy, regenerate, edit, delete)
     */
    renderMessage(message, isStreaming = false) {
        const { role, content, image, timestamp } = message;

        const messageEl = document.createElement('div');
        messageEl.className = `message ${role}`;
        messageEl.dataset.timestamp = timestamp || Date.now();
        messageEl.dataset.messageId = message.id || `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Avatar
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        if (role === 'user') {
            avatar.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>`;
        } else {
            avatar.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/></svg>`;
        }

        // Message wrapper (content + actions)
        const messageWrapper = document.createElement('div');
        messageWrapper.className = 'message-wrapper';

        // Content
        const contentEl = document.createElement('div');
        contentEl.className = 'message-content';

        if (image) {
            // Image message
            const imgContainer = document.createElement('div');
            imgContainer.className = 'message-image';
            const img = document.createElement('img');
            img.src = image;
            img.alt = 'Generated image';
            img.onclick = () => window.open(image, '_blank');
            imgContainer.appendChild(img);

            // Image actions
            const imgActions = document.createElement('div');
            imgActions.className = 'image-actions';
            imgActions.innerHTML = `
                <button class="btn-secondary btn-sm" onclick="UI.downloadImage('${image}')">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Download
                </button>
            `;
            imgContainer.appendChild(imgActions);
            contentEl.appendChild(imgContainer);
        } else if (content) {
            contentEl.innerHTML = Markdown.parse(content);
        }

        // Timestamp
        const timestampEl = document.createElement('div');
        timestampEl.className = 'message-timestamp';
        timestampEl.textContent = this.formatTime(timestamp || Date.now());

        // Message actions
        const actionsEl = document.createElement('div');
        actionsEl.className = 'message-actions';

        if (!isStreaming) {
            // Copy button (for all messages)
            actionsEl.innerHTML = `
                <button class="action-btn copy-msg-btn" title="Copy message" onclick="UI.copyMessage(this)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                </button>
            `;

            // Assistant-specific actions
            if (role === 'assistant') {
                actionsEl.innerHTML += `
                    <button class="action-btn regenerate-btn" title="Regenerate response" onclick="Chat.regenerateResponse(this)">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M23 4v6h-6"/>
                            <path d="M1 20v-6h6"/>
                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                        </svg>
                    </button>
                `;
            }

            // User message actions (edit, delete)
            if (role === 'user') {
                actionsEl.innerHTML += `
                    <button class="action-btn edit-btn" title="Edit message" onclick="Chat.editMessage(this)">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                    <button class="action-btn delete-btn" title="Delete message" onclick="Chat.deleteMessage(this)">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                `;
            }
        }

        if (isStreaming) {
            messageEl.classList.add('streaming');
        }

        messageWrapper.appendChild(contentEl);
        messageWrapper.appendChild(timestampEl);
        messageWrapper.appendChild(actionsEl);

        messageEl.appendChild(avatar);
        messageEl.appendChild(messageWrapper);

        this.elements.messages.appendChild(messageEl);
        this.hideEmptyState();
        this.scrollToBottom();

        // Apply syntax highlighting for non-streaming messages
        if (!isStreaming) {
            Markdown.highlightCode(messageEl);
        }

        return messageEl;
    },

    /**
     * Copy message content
     */
    async copyMessage(button) {
        const messageEl = button.closest('.message');
        const contentEl = messageEl.querySelector('.message-content');
        const text = contentEl.textContent || contentEl.innerText;

        try {
            await navigator.clipboard.writeText(text);
            button.classList.add('copied');
            button.innerHTML = `
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"/>
                </svg>
            `;

            setTimeout(() => {
                button.classList.remove('copied');
                button.innerHTML = `
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                `;
            }, 2000);

            this.showToast('Copied to clipboard', 'success');
        } catch (error) {
            console.error('Copy failed:', error);
            this.showToast('Failed to copy', 'error');
        }
    },

    /**
     * Format time for display
     */
    formatTime(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    },

    /**
     * Update a streaming message
     */
    updateStreamingMessage(messageEl, content) {
        const contentEl = messageEl.querySelector('.message-content');
        if (contentEl) {
            contentEl.innerHTML = Markdown.parse(content);
            this.scrollToBottom();
        }
    },

    /**
     * Finish streaming (remove streaming class, add actions)
     */
    finishStreaming(messageEl) {
        messageEl.classList.remove('streaming');

        // Apply syntax highlighting to code blocks
        Markdown.highlightCode(messageEl);

        // Add actions after streaming completes
        const actionsEl = messageEl.querySelector('.message-actions');
        if (actionsEl && actionsEl.children.length === 0) {
            actionsEl.innerHTML = `
                <button class="action-btn copy-msg-btn" title="Copy message" onclick="UI.copyMessage(this)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                    </svg>
                </button>
                <button class="action-btn regenerate-btn" title="Regenerate response" onclick="Chat.regenerateResponse(this)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M23 4v6h-6"/>
                        <path d="M1 20v-6h6"/>
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                    </svg>
                </button>
            `;
        }

        // Hide stop button, show send button
        this.toggleStopButton(false);
    },

    /**
     * Toggle stop/send button visibility
     */
    toggleStopButton(showStop) {
        const sendBtn = this.elements.sendBtn;
        const stopBtn = this.elements.stopBtn;

        if (stopBtn) {
            stopBtn.classList.toggle('hidden', !showStop);
        }
        if (sendBtn) {
            sendBtn.classList.toggle('hidden', showStop);
        }
    },

    /**
     * Clear all messages
     */
    clearMessages() {
        this.elements.messages.innerHTML = '';
        this.showEmptyState();
    },

    /**
     * Show empty state
     */
    showEmptyState() {
        if (this.elements.emptyState) {
            this.elements.emptyState.classList.remove('hidden');
        }
    },

    /**
     * Hide empty state
     */
    hideEmptyState() {
        if (this.elements.emptyState) {
            this.elements.emptyState.classList.add('hidden');
        }
    },

    /**
     * Scroll messages to bottom
     */
    scrollToBottom() {
        if (this.elements.messagesContainer) {
            this.elements.messagesContainer.scrollTop = this.elements.messagesContainer.scrollHeight;
        }
    },

    /**
     * Show typing indicator
     */
    showTypingIndicator() {
        if (this.elements.typingIndicator) {
            this.elements.typingIndicator.classList.remove('hidden');
            this.scrollToBottom();
        }
        this.toggleStopButton(true);
    },

    /**
     * Hide typing indicator
     */
    hideTypingIndicator() {
        if (this.elements.typingIndicator) {
            this.elements.typingIndicator.classList.add('hidden');
        }
    },

    /**
     * Toggle sidebar
     */
    toggleSidebar() {
        const sidebar = this.elements.sidebar;
        const main = document.querySelector('.main');
        const isOpen = !sidebar.classList.contains('collapsed');

        if (isOpen) {
            // Close sidebar
            sidebar.classList.add('collapsed');
            sidebar.classList.remove('open');
            if (main) main.classList.add('sidebar-collapsed');
        } else {
            // Open sidebar
            sidebar.classList.remove('collapsed');
            sidebar.classList.add('open');
            if (main) main.classList.remove('sidebar-collapsed');
        }

        AppState.set({ sidebarOpen: !isOpen });

        // Handle mobile backdrop
        this.toggleSidebarBackdrop(!isOpen);
    },

    /**
     * Toggle sidebar backdrop (mobile)
     */
    toggleSidebarBackdrop(show) {
        let backdrop = document.querySelector('.sidebar-backdrop');

        if (show && window.innerWidth <= 768) {
            if (!backdrop) {
                backdrop = document.createElement('div');
                backdrop.className = 'sidebar-backdrop';
                backdrop.onclick = () => this.toggleSidebar();
                document.body.appendChild(backdrop);
            }
            setTimeout(() => backdrop.classList.add('visible'), 10);
        } else if (backdrop) {
            backdrop.classList.remove('visible');
            setTimeout(() => backdrop.remove(), 300);
        }
    },

    /**
     * Populate model selector
     */
    populateModels(models) {
        const selector = this.elements.modelSelector;
        if (!selector) return;

        selector.innerHTML = '';

        // Group models by provider
        const providers = {};
        models.forEach(model => {
            const provider = model.provider || 'Other';
            if (!providers[provider]) {
                providers[provider] = [];
            }
            providers[provider].push(model);
        });

        // Create optgroups
        Object.entries(providers).forEach(([provider, providerModels]) => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = provider;

            providerModels.forEach(model => {
                const option = document.createElement('option');
                option.value = model.id;
                option.textContent = model.name || model.id;
                optgroup.appendChild(option);
            });

            selector.appendChild(optgroup);
        });

        // Set current value
        const currentModel = AppState.get('selectedModel');
        if (currentModel) {
            selector.value = currentModel;
        }
    },

    /**
     * Show modal
     */
    showModal(title, bodyContent, footerContent) {
        this.elements.modalTitle.textContent = title;
        this.elements.modalBody.innerHTML = bodyContent;
        this.elements.modalFooter.innerHTML = footerContent;
        this.elements.modalOverlay.classList.remove('hidden');

        // Focus first input if exists
        const firstInput = this.elements.modalBody.querySelector('input, textarea');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 100);
        }
    },

    /**
     * Hide modal
     */
    hideModal() {
        this.elements.modalOverlay.classList.add('hidden');
    },

    /**
     * Show toast notification with icon
     */
    showToast(message, type = 'info', duration = 3000) {
        const icons = {
            success: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
            error: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            warning: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
            info: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${icons[type] || icons.info}</span>
            <span class="toast-message">${message}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
            </button>
        `;

        this.elements.toastContainer.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        if (duration > 0) {
            setTimeout(() => {
                toast.classList.remove('show');
                toast.classList.add('hide');
                setTimeout(() => toast.remove(), 300);
            }, duration);
        }
    },

    /**
     * Enable/disable send button based on input
     */
    updateSendButton() {
        const hasContent = this.elements.messageInput.value.trim().length > 0;
        const isStreaming = AppState.get('isStreaming');
        this.elements.sendBtn.disabled = !hasContent || isStreaming;

        // Update character counter
        this.updateCharCounter();
    },

    /**
     * Update character counter
     */
    updateCharCounter() {
        const counter = this.elements.charCounter;
        if (counter) {
            const length = this.elements.messageInput.value.length;
            counter.textContent = length > 0 ? `${length}` : '';
            counter.classList.toggle('visible', length > 0);
        }
    },

    /**
     * Auto-resize textarea
     */
    autoResizeInput() {
        const input = this.elements.messageInput;
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 200) + 'px';
    },

    /**
     * Update mode indicator
     */
    updateModeIndicator(isImageMode) {
        const indicator = this.elements.modeIndicator;
        if (indicator) {
            const badge = indicator.querySelector('.mode-badge');
            if (isImageMode) {
                badge.textContent = 'Image';
                badge.className = 'mode-badge image-mode';
            } else {
                badge.textContent = 'Chat';
                badge.className = 'mode-badge chat-mode';
            }
        }
    },

    /**
     * Show offline banner
     */
    showOfflineBanner() {
        let banner = this.elements.offlineBanner;
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'offline-banner';
            banner.className = 'offline-banner';
            banner.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="1" y1="1" x2="23" y2="23"/>
                    <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/>
                    <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/>
                    <path d="M10.71 5.05A16 16 0 0 1 22.58 9"/>
                    <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/>
                    <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
                    <line x1="12" y1="20" x2="12.01" y2="20"/>
                </svg>
                <span>You're offline. Some features may be unavailable.</span>
            `;
            document.body.insertBefore(banner, document.body.firstChild);
            this.elements.offlineBanner = banner;
        }
        banner.classList.add('show');
    },

    /**
     * Hide offline banner
     */
    hideOfflineBanner() {
        const banner = this.elements.offlineBanner;
        if (banner) {
            banner.classList.remove('show');
        }
    },

    /**
     * Download image
     */
    async downloadImage(url) {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = `ai-image-${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(blobUrl);

            this.showToast('Image downloaded!', 'success');
        } catch (error) {
            console.error('Download failed:', error);
            this.showToast('Failed to download image', 'error');
        }
    },

    /**
     * Format date for display
     */
    formatDate(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;

        // Today
        if (diff < 24 * 60 * 60 * 1000 && date.getDate() === now.getDate()) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }

        // Yesterday
        if (diff < 48 * 60 * 60 * 1000) {
            return 'Yesterday';
        }

        // This week
        if (diff < 7 * 24 * 60 * 60 * 1000) {
            return date.toLocaleDateString([], { weekday: 'short' });
        }

        // Older
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    },

    /**
     * Show loading skeleton
     */
    showLoadingSkeleton() {
        const skeleton = document.createElement('div');
        skeleton.className = 'message assistant loading-skeleton';
        skeleton.innerHTML = `
            <div class="message-avatar">
                <div class="skeleton-avatar"></div>
            </div>
            <div class="message-wrapper">
                <div class="message-content">
                    <div class="skeleton-line" style="width: 80%"></div>
                    <div class="skeleton-line" style="width: 60%"></div>
                    <div class="skeleton-line" style="width: 70%"></div>
                </div>
            </div>
        `;
        this.elements.messages.appendChild(skeleton);
        this.scrollToBottom();
        return skeleton;
    },

    /**
     * Remove loading skeleton
     */
    removeLoadingSkeleton() {
        const skeleton = this.elements.messages.querySelector('.loading-skeleton');
        if (skeleton) {
            skeleton.remove();
        }
    }
};

// Make it globally available
window.UI = UI;
