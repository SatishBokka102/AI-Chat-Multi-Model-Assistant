/**
 * Theme Module
 * Handles dark/light theme switching with auto detection
 */

const Theme = {
    // Theme options: 'dark', 'light', 'auto'
    mediaQuery: null,

    /**
     * Initialize theme
     */
    init() {
        // Setup media query for system preference
        this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        // Load saved theme preference
        const savedTheme = AppState.get('themePreference') || 'auto';
        this.setTheme(savedTheme);

        // Listen for system preference changes
        this.mediaQuery.addEventListener('change', (e) => {
            const currentPref = AppState.get('themePreference');
            if (currentPref === 'auto') {
                this.applyTheme(e.matches ? 'dark' : 'light');
            }
        });

        // Setup toggle listener
        UI.elements.themeToggle.addEventListener('click', () => {
            this.toggle();
        });
    },

    /**
     * Set theme preference
     */
    setTheme(preference) {
        AppState.set({ themePreference: preference });

        if (preference === 'auto') {
            const systemDark = this.mediaQuery.matches;
            this.applyTheme(systemDark ? 'dark' : 'light');
        } else {
            this.applyTheme(preference);
        }

        this.updateToggleButton(preference);
    },

    /**
     * Apply theme to document
     */
    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        AppState.set({ theme });
    },

    /**
     * Toggle between themes (dark -> light -> auto -> dark)
     */
    toggle() {
        const currentPref = AppState.get('themePreference') || 'dark';
        let newPref;

        // Cycle through: dark -> light -> auto -> dark
        if (currentPref === 'dark') {
            newPref = 'light';
        } else if (currentPref === 'light') {
            newPref = 'auto';
        } else {
            newPref = 'dark';
        }

        this.setTheme(newPref);

        // Show toast with current mode
        const modeNames = { dark: 'Dark', light: 'Light', auto: 'Auto (System)' };
        UI.showToast(`Theme: ${modeNames[newPref]}`, 'info', 2000);
    },

    /**
     * Update toggle button appearance
     */
    updateToggleButton(preference) {
        const toggle = UI.elements.themeToggle;
        if (!toggle) return;

        // Remove all theme classes
        toggle.classList.remove('theme-dark', 'theme-light', 'theme-auto');
        toggle.classList.add(`theme-${preference}`);

        // Update title
        const titles = { dark: 'Dark mode', light: 'Light mode', auto: 'Auto (System)' };
        toggle.title = titles[preference];
    },

    /**
     * Get current theme
     */
    getTheme() {
        return AppState.get('theme');
    },

    /**
     * Get theme preference
     */
    getPreference() {
        return AppState.get('themePreference') || 'auto';
    }
};

// Make it globally available
window.Theme = Theme;
