/**
 * Voice Module
 * Handles voice input using Web Speech API
 */

const Voice = {
    recognition: null,
    isSupported: false,

    /**
     * Initialize voice recognition
     */
    init() {
        // Check for Web Speech API support
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (SpeechRecognition) {
            this.isSupported = true;
            this.recognition = new SpeechRecognition();
            this.setupRecognition();
            this.setupEventListeners();
        } else {
            this.isSupported = false;
            // Hide voice button if not supported
            if (UI.elements.voiceBtn) {
                UI.elements.voiceBtn.style.display = 'none';
            }
            console.log('Web Speech API not supported');
        }
    },

    /**
     * Setup recognition settings
     */
    setupRecognition() {
        if (!this.recognition) return;

        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';

        // Handle results
        this.recognition.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }

            // Update input with transcript
            UI.elements.messageInput.value = transcript;
            UI.updateSendButton();
            UI.autoResizeInput();
        };

        // Handle end
        this.recognition.onend = () => {
            this.stopRecording();
        };

        // Handle error
        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.stopRecording();

            if (event.error === 'not-allowed') {
                UI.showToast('Microphone access denied. Please allow microphone access.', 'error');
            } else if (event.error === 'no-speech') {
                UI.showToast('No speech detected. Please try again.', 'info');
            } else {
                UI.showToast('Voice input error. Please try again.', 'error');
            }
        };
    },

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        if (UI.elements.voiceBtn) {
            UI.elements.voiceBtn.addEventListener('click', () => {
                this.toggle();
            });
        }
    },

    /**
     * Toggle recording
     */
    toggle() {
        if (AppState.get('isRecording')) {
            this.stop();
        } else {
            this.start();
        }
    },

    /**
     * Start recording
     */
    start() {
        if (!this.isSupported || !this.recognition) {
            UI.showToast('Voice input is not supported in this browser', 'error');
            return;
        }

        try {
            this.recognition.start();
            this.startRecording();
        } catch (error) {
            console.error('Failed to start recognition:', error);
            UI.showToast('Failed to start voice input', 'error');
        }
    },

    /**
     * Stop recording
     */
    stop() {
        if (this.recognition) {
            try {
                this.recognition.stop();
            } catch (error) {
                console.error('Failed to stop recognition:', error);
            }
        }
        this.stopRecording();
    },

    /**
     * Update UI for recording state
     */
    startRecording() {
        AppState.set({ isRecording: true });

        if (UI.elements.voiceBtn) {
            UI.elements.voiceBtn.classList.add('recording');
            const micIcon = UI.elements.voiceBtn.querySelector('.mic-icon');
            const recordingIcon = UI.elements.voiceBtn.querySelector('.mic-recording-icon');

            if (micIcon) micIcon.classList.add('hidden');
            if (recordingIcon) recordingIcon.classList.remove('hidden');
        }

        UI.showToast('Listening...', 'info', 0);
    },

    /**
     * Update UI for stopped state
     */
    stopRecording() {
        AppState.set({ isRecording: false });

        if (UI.elements.voiceBtn) {
            UI.elements.voiceBtn.classList.remove('recording');
            const micIcon = UI.elements.voiceBtn.querySelector('.mic-icon');
            const recordingIcon = UI.elements.voiceBtn.querySelector('.mic-recording-icon');

            if (micIcon) micIcon.classList.remove('hidden');
            if (recordingIcon) recordingIcon.classList.add('hidden');
        }

        // Remove listening toast
        const toasts = document.querySelectorAll('.toast');
        toasts.forEach(toast => {
            if (toast.textContent.includes('Listening')) {
                toast.remove();
            }
        });
    }
};

// Make it globally available
window.Voice = Voice;
