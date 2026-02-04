/**
 * Chat Module
 * Handles chat functionality and message flow
 */

const Chat = {
    /**
     * Initialize chat functionality
     */
    init() {
        this.setupEventListeners();
        this.setupPromptSuggestions();
        this.setupStopButton();
    },

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        const { chatForm, messageInput, sendBtn } = UI.elements;

        // Form submission
        chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSend();
        });

        // Input changes
        messageInput.addEventListener('input', () => {
            UI.updateSendButton();
            UI.autoResizeInput();
        });

        // Enter to send, Shift+Enter for newline
        messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!sendBtn.disabled) {
                    this.handleSend();
                }
            }
        });
    },

    /**
     * Setup stop button
     */
    setupStopButton() {
        const stopBtn = UI.elements.stopBtn;
        if (stopBtn) {
            stopBtn.addEventListener('click', () => {
                this.stopGeneration();
            });
        }
    },

    /**
     * Stop current generation
     */
    stopGeneration() {
        if (AI.stopGeneration()) {
            UI.showToast('Generation stopped', 'info');
            UI.hideTypingIndicator();
            UI.toggleStopButton(false);
        }
    },

    /**
     * Setup prompt suggestions click handlers
     */
    setupPromptSuggestions() {
        const suggestions = document.querySelectorAll('.prompt-card');
        suggestions.forEach(card => {
            card.addEventListener('click', () => {
                const prompt = card.dataset.prompt;
                if (prompt) {
                    UI.elements.messageInput.value = prompt;
                    UI.updateSendButton();
                    UI.autoResizeInput();
                    UI.elements.messageInput.focus();
                }
            });
        });
    },

    /**
     * Handle sending a message
     */
    async handleSend() {
        const input = UI.elements.messageInput;
        const message = input.value.trim();

        if (!message || AppState.get('isStreaming')) return;

        // Check if in image mode
        if (AppState.get('isImageMode')) {
            await this.handleImageGeneration(message);
            return;
        }

        // Clear input
        input.value = '';
        input.style.height = 'auto';
        UI.updateSendButton();

        // Get or create conversation
        let conversation = AppState.getCurrentConversation();
        if (!conversation) {
            conversation = Storage.createConversation();
            Sidebar.renderConversations();
            // Update URL with new conversation ID (ChatGPT style: #c/uuid)
            window.history.pushState(null, '', `#c/${conversation.id}`);
            // Save as last conversation
            AppState.set({ lastConversationId: conversation.id });
        }

        // Add user message
        const userMessage = {
            role: 'user',
            content: message,
            timestamp: Date.now(),
            id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        };

        Storage.addMessage(conversation.id, userMessage);
        UI.renderMessage(userMessage);

        // Update sidebar (title may have changed)
        Sidebar.renderConversations();

        // Show typing indicator
        UI.showTypingIndicator();
        AppState.set({ isStreaming: true });

        try {
            // Create assistant message placeholder
            const assistantMessage = {
                role: 'assistant',
                content: '',
                timestamp: Date.now(),
                id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
            };

            const messageEl = UI.renderMessage(assistantMessage, true);
            UI.hideTypingIndicator();

            // Send to AI and handle streaming
            const response = await AI.chat(message);

            await AI.handleStream(
                response,
                // onChunk
                (chunk, fullText) => {
                    UI.updateStreamingMessage(messageEl, fullText);
                },
                // onComplete
                (fullText) => {
                    assistantMessage.content = fullText;
                    Storage.addMessage(conversation.id, assistantMessage);
                    UI.finishStreaming(messageEl);
                    AppState.set({ isStreaming: false });
                },
                // onError
                (error) => {
                    console.error('Streaming error:', error);
                    const errorContent = 'Sorry, an error occurred. Please try again.';
                    UI.updateStreamingMessage(messageEl, errorContent);
                    messageEl.classList.add('error');
                    AppState.set({ isStreaming: false });
                    UI.toggleStopButton(false);
                    UI.showToast('Failed to get response', 'error');
                }
            );

        } catch (error) {
            console.error('Send message error:', error);
            UI.hideTypingIndicator();
            AppState.set({ isStreaming: false });
            UI.toggleStopButton(false);
            UI.showToast('Failed to send message', 'error');
        }
    },

    /**
     * Regenerate the last assistant response
     */
    async regenerateResponse(button) {
        const messageEl = button.closest('.message');
        const conversation = AppState.getCurrentConversation();

        if (!conversation || AppState.get('isStreaming')) return;

        // Find the user message that triggered this response
        const messages = conversation.messages;
        const assistantIndex = messages.findIndex(m =>
            m.timestamp == messageEl.dataset.timestamp ||
            m.id === messageEl.dataset.messageId
        );

        if (assistantIndex <= 0) return;

        // Get the previous user message
        const userMessage = messages[assistantIndex - 1];
        if (!userMessage || userMessage.role !== 'user') return;

        // Remove the current assistant message from storage
        messages.splice(assistantIndex, 1);
        Storage.updateConversation(conversation.id, { messages });

        // Remove from DOM
        messageEl.remove();

        // Regenerate
        UI.showTypingIndicator();
        AppState.set({ isStreaming: true });

        try {
            const assistantMessage = {
                role: 'assistant',
                content: '',
                timestamp: Date.now(),
                id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
            };

            const newMessageEl = UI.renderMessage(assistantMessage, true);
            UI.hideTypingIndicator();

            // Rebuild messages for context (excluding the removed assistant message)
            const contextMessages = messages.slice(0, assistantIndex);
            const response = await AI.chat(userMessage.content, {
                messages: contextMessages
            });

            await AI.handleStream(
                response,
                (chunk, fullText) => {
                    UI.updateStreamingMessage(newMessageEl, fullText);
                },
                (fullText) => {
                    assistantMessage.content = fullText;
                    Storage.addMessage(conversation.id, assistantMessage);
                    UI.finishStreaming(newMessageEl);
                    AppState.set({ isStreaming: false });
                    UI.showToast('Response regenerated', 'success');
                },
                (error) => {
                    console.error('Regenerate error:', error);
                    UI.updateStreamingMessage(newMessageEl, 'Sorry, an error occurred.');
                    newMessageEl.classList.add('error');
                    AppState.set({ isStreaming: false });
                    UI.toggleStopButton(false);
                }
            );
        } catch (error) {
            console.error('Regenerate error:', error);
            UI.hideTypingIndicator();
            AppState.set({ isStreaming: false });
            UI.toggleStopButton(false);
            UI.showToast('Failed to regenerate', 'error');
        }
    },

    /**
     * Edit a user message
     */
    editMessage(button) {
        const messageEl = button.closest('.message');
        const contentEl = messageEl.querySelector('.message-content');
        const originalContent = contentEl.textContent || contentEl.innerText;

        const bodyContent = `
            <textarea id="edit-message-input" class="modal-input" style="min-height: 100px; resize: vertical;">${this.escapeHtml(originalContent)}</textarea>
        `;

        const footerContent = `
            <button class="btn-secondary" onclick="UI.hideModal()">Cancel</button>
            <button class="btn-primary" id="save-edit-btn">Save & Regenerate</button>
        `;

        UI.showModal('Edit Message', bodyContent, footerContent);

        // Handle save
        document.getElementById('save-edit-btn').addEventListener('click', () => {
            const newContent = document.getElementById('edit-message-input').value.trim();
            if (newContent && newContent !== originalContent) {
                this.applyMessageEdit(messageEl, newContent);
            }
            UI.hideModal();
        });
    },

    /**
     * Apply message edit and regenerate response
     */
    async applyMessageEdit(messageEl, newContent) {
        const conversation = AppState.getCurrentConversation();
        if (!conversation) return;

        const messages = conversation.messages;
        const messageIndex = messages.findIndex(m =>
            m.timestamp == messageEl.dataset.timestamp ||
            m.id === messageEl.dataset.messageId
        );

        if (messageIndex === -1) return;

        // Update the message content
        messages[messageIndex].content = newContent;

        // Remove all messages after this one (they'll be regenerated)
        messages.splice(messageIndex + 1);
        Storage.updateConversation(conversation.id, { messages });

        // Update DOM - remove all subsequent messages
        const allMessages = UI.elements.messages.querySelectorAll('.message');
        let foundMessage = false;
        allMessages.forEach(msg => {
            if (foundMessage) {
                msg.remove();
            }
            if (msg === messageEl) {
                foundMessage = true;
            }
        });

        // Update the content in DOM
        messageEl.querySelector('.message-content').innerHTML = Markdown.parse(newContent);

        // Regenerate response
        UI.showTypingIndicator();
        AppState.set({ isStreaming: true });

        try {
            const assistantMessage = {
                role: 'assistant',
                content: '',
                timestamp: Date.now(),
                id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
            };

            const newMessageEl = UI.renderMessage(assistantMessage, true);
            UI.hideTypingIndicator();

            const response = await AI.chat(newContent);

            await AI.handleStream(
                response,
                (chunk, fullText) => {
                    UI.updateStreamingMessage(newMessageEl, fullText);
                },
                (fullText) => {
                    assistantMessage.content = fullText;
                    Storage.addMessage(conversation.id, assistantMessage);
                    UI.finishStreaming(newMessageEl);
                    AppState.set({ isStreaming: false });
                    UI.showToast('Message updated', 'success');
                },
                (error) => {
                    UI.updateStreamingMessage(newMessageEl, 'Sorry, an error occurred.');
                    newMessageEl.classList.add('error');
                    AppState.set({ isStreaming: false });
                    UI.toggleStopButton(false);
                }
            );
        } catch (error) {
            UI.hideTypingIndicator();
            AppState.set({ isStreaming: false });
            UI.toggleStopButton(false);
            UI.showToast('Failed to regenerate after edit', 'error');
        }
    },

    /**
     * Delete a message
     */
    deleteMessage(button) {
        const messageEl = button.closest('.message');

        const bodyContent = `
            <p>Are you sure you want to delete this message? This will also delete all subsequent messages in the conversation.</p>
        `;

        const footerContent = `
            <button class="btn-secondary" onclick="UI.hideModal()">Cancel</button>
            <button class="btn-danger" id="confirm-delete-btn">Delete</button>
        `;

        UI.showModal('Delete Message', bodyContent, footerContent);

        document.getElementById('confirm-delete-btn').addEventListener('click', () => {
            this.applyMessageDelete(messageEl);
            UI.hideModal();
        });
    },

    /**
     * Apply message deletion
     */
    applyMessageDelete(messageEl) {
        const conversation = AppState.getCurrentConversation();
        if (!conversation) return;

        const messages = conversation.messages;
        const messageIndex = messages.findIndex(m =>
            m.timestamp == messageEl.dataset.timestamp ||
            m.id === messageEl.dataset.messageId
        );

        if (messageIndex === -1) return;

        // Remove this message and all after it
        messages.splice(messageIndex);
        Storage.updateConversation(conversation.id, { messages });

        // Update DOM
        const allMessages = UI.elements.messages.querySelectorAll('.message');
        let foundMessage = false;
        allMessages.forEach(msg => {
            if (foundMessage || msg === messageEl) {
                foundMessage = true;
                msg.remove();
            }
        });

        // Show empty state if no messages left
        if (messages.length === 0) {
            UI.showEmptyState();
        }

        UI.showToast('Message deleted', 'success');
        Sidebar.renderConversations();
    },

    /**
     * Handle image generation
     */
    async handleImageGeneration(prompt) {
        const input = UI.elements.messageInput;

        // Clear input
        input.value = '';
        input.style.height = 'auto';
        UI.updateSendButton();

        // Get or create conversation
        let conversation = AppState.getCurrentConversation();
        if (!conversation) {
            conversation = Storage.createConversation();
            Sidebar.renderConversations();
            // Update URL with new conversation ID (ChatGPT style: #c/uuid)
            window.history.pushState(null, '', `#c/${conversation.id}`);
            // Save as last conversation
            AppState.set({ lastConversationId: conversation.id });
        }

        // Add user message
        const userMessage = {
            role: 'user',
            content: `[Image Request] ${prompt}`,
            timestamp: Date.now(),
            id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        };

        Storage.addMessage(conversation.id, userMessage);
        UI.renderMessage(userMessage);

        // Show typing indicator
        UI.showTypingIndicator();
        AppState.set({ isStreaming: true });

        try {
            // Generate image
            const imageUrl = await AI.generateImage(prompt);

            UI.hideTypingIndicator();

            // Add assistant message with image
            const assistantMessage = {
                role: 'assistant',
                content: `Here's the generated image for: "${prompt}"`,
                image: imageUrl,
                timestamp: Date.now(),
                id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
            };

            Storage.addMessage(conversation.id, assistantMessage);
            UI.renderMessage(assistantMessage);

            AppState.set({ isStreaming: false });
            UI.toggleStopButton(false);
            UI.showToast('Image generated!', 'success');

        } catch (error) {
            console.error('Image generation error:', error);
            UI.hideTypingIndicator();
            AppState.set({ isStreaming: false });
            UI.toggleStopButton(false);
            UI.showToast('Failed to generate image', 'error');

            // Add error message
            const errorMessage = {
                role: 'assistant',
                content: 'Sorry, I couldn\'t generate that image. Please try again.',
                timestamp: Date.now()
            };
            UI.renderMessage(errorMessage);
        }
    },

    /**
     * Load and display a conversation
     * @param {string} conversationId - The ID of the conversation to load
     * @param {boolean} updateURL - Whether to update the URL hash (default: true)
     */
    loadConversation(conversationId, updateURL = true) {
        const conversations = Storage.loadConversations();
        const conversation = conversations[conversationId];

        if (!conversation) return;

        // Set as current
        AppState.set({
            currentConversationId: conversationId,
            lastConversationId: conversationId,
            conversations
        });

        // Update URL hash (ChatGPT style: #c/uuid)
        if (updateURL) {
            window.history.pushState(null, '', `#c/${conversationId}`);
        }

        // Update model selector
        if (conversation.model && UI.elements.modelSelector) {
            UI.elements.modelSelector.value = conversation.model;
            AppState.set({ selectedModel: conversation.model });
        }

        // Clear and render messages
        UI.clearMessages();

        if (conversation.messages.length === 0) {
            UI.showEmptyState();
        } else {
            UI.hideEmptyState();
            conversation.messages.forEach(msg => UI.renderMessage(msg));
        }

        // Update sidebar selection
        Sidebar.highlightConversation(conversationId);
    },

    /**
     * Start a new chat
     * @param {boolean} updateURL - Whether to update the URL (default: true)
     */
    newChat(updateURL = true) {
        // Clear current conversation
        AppState.set({ currentConversationId: null });

        // Clear URL hash
        if (updateURL) {
            window.history.pushState(null, '', window.location.pathname);
        }

        // Clear messages
        UI.clearMessages();
        UI.showEmptyState();

        // Clear input
        UI.elements.messageInput.value = '';
        UI.updateSendButton();

        // Focus input
        UI.elements.messageInput.focus();

        // Update sidebar
        Sidebar.renderConversations();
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
window.Chat = Chat;
