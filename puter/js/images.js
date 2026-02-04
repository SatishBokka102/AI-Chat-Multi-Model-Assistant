/**
 * Images Module
 * Handles image generation mode
 */

const Images = {
    /**
     * Initialize image mode
     */
    init() {
        this.setupEventListeners();
    },

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        if (UI.elements.imageModeBtn) {
            UI.elements.imageModeBtn.addEventListener('click', () => {
                this.toggle();
            });
        }
    },

    /**
     * Toggle image mode
     */
    toggle() {
        const isImageMode = !AppState.get('isImageMode');
        AppState.set({ isImageMode });

        // Update button state
        if (UI.elements.imageModeBtn) {
            UI.elements.imageModeBtn.classList.toggle('active', isImageMode);
        }

        // Update mode indicator
        UI.updateModeIndicator(isImageMode);

        // Update placeholder
        if (UI.elements.messageInput) {
            UI.elements.messageInput.placeholder = isImageMode
                ? 'Describe the image you want to generate...'
                : 'Type your message...';
        }

        // Show toast
        UI.showToast(
            isImageMode ? 'Image generation mode enabled' : 'Chat mode enabled',
            'info',
            2000
        );
    },

    /**
     * Check if image mode is active
     */
    isActive() {
        return AppState.get('isImageMode');
    }
};

// Make it globally available
window.Images = Images;
