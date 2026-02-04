/**
 * Markdown Parser
 * Simple markdown to HTML converter for chat messages
 * With Prism.js syntax highlighting support
 */

const Markdown = {
    /**
     * Parse markdown text to HTML
     */
    parse(text) {
        if (!text) return '';

        let html = this.escapeHtml(text);

        // Code blocks (```language\ncode\n```)
        html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
            const language = lang || 'plaintext';
            const escapedCode = code.trim();
            return `<pre class="code-block" data-language="${language}"><code class="language-${language}">${escapedCode}</code><button class="copy-btn" onclick="Markdown.copyCode(this)">Copy</button></pre>`;
        });

        // Inline code (`code`)
        html = html.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

        // Bold (**text** or __text__)
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');

        // Italic (*text* or _text_) - be careful not to match already processed bold
        html = html.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
        html = html.replace(/(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/g, '<em>$1</em>');

        // Strikethrough (~~text~~)
        html = html.replace(/~~(.+?)~~/g, '<del>$1</del>');

        // Links ([text](url))
        html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

        // Headers (# Header)
        html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
        html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
        html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

        // Unordered lists (- item or * item)
        html = html.replace(/^[\-\*] (.+)$/gm, '<li>$1</li>');
        html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

        // Ordered lists (1. item)
        html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

        // Horizontal rule (---)
        html = html.replace(/^---$/gm, '<hr>');

        // Blockquotes (> text)
        html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

        // Line breaks - convert double newlines to paragraphs
        html = html.split(/\n\n+/).map(para => {
            // Don't wrap if it's already a block element
            if (para.match(/^<(pre|ul|ol|h[1-6]|blockquote|hr)/)) {
                return para;
            }
            // Convert single newlines within paragraphs to <br>
            return `<p>${para.replace(/\n/g, '<br>')}</p>`;
        }).join('');

        return html;
    },

    /**
     * Escape HTML special characters
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * Apply syntax highlighting to code blocks
     */
    highlightCode(container) {
        if (typeof Prism !== 'undefined') {
            const codeBlocks = container.querySelectorAll('pre.code-block code');
            codeBlocks.forEach(block => {
                Prism.highlightElement(block);
            });
        }
    },

    /**
     * Copy code to clipboard
     */
    async copyCode(button) {
        const pre = button.parentElement;
        const code = pre.querySelector('code');
        const text = code.textContent;

        try {
            await navigator.clipboard.writeText(text);
            button.textContent = 'Copied!';
            button.classList.add('copied');

            setTimeout(() => {
                button.textContent = 'Copy';
                button.classList.remove('copied');
            }, 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
            button.textContent = 'Failed';
            setTimeout(() => {
                button.textContent = 'Copy';
            }, 2000);
        }
    },

    /**
     * Add copy buttons to all code blocks in a container
     */
    addCopyButtons(container) {
        const codeBlocks = container.querySelectorAll('pre.code-block');
        codeBlocks.forEach(block => {
            if (!block.querySelector('.copy-btn')) {
                const btn = document.createElement('button');
                btn.className = 'copy-btn';
                btn.textContent = 'Copy';
                btn.onclick = () => this.copyCode(btn);
                block.appendChild(btn);
            }
        });
    }
};

// Make it globally available
window.Markdown = Markdown;
