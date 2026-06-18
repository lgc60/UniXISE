/**
 * Nexus Learning - Global Core Script
 * File unico di gestione dei comportamenti di interfaccia, stato globale e utility.
 */
window.Nexus = window.Nexus || {};

// Registro per agganciare istanze esterne (es. Monaco Editor)
window.Nexus.registry = {
    editorInstance: null,
    onThemeChangeCallbacks: []
};

window.Nexus.Theme = (function() {
    const THEME_KEY = 'theme';
    const DEFAULT_THEME = 'dark';

    function getSavedTheme() {
        return localStorage.getItem(THEME_KEY) || DEFAULT_THEME;
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(THEME_KEY, theme);

        // Aggiorna icone Sun/Moon se presenti nel DOM
        const sunIcon = document.getElementById('sunIcon');
        const moonIcon = document.getElementById('moonIcon');

        if (sunIcon && moonIcon) {
            if (theme === 'dark') {
                sunIcon.style.display = 'block';
                moonIcon.style.display = 'none';
            } else {
                sunIcon.style.display = 'none';
                moonIcon.style.display = 'block';
            }
        }

        // Sincronizza il tema di Monaco Editor se attivo
        if (window.monaco) {
            const monacoTheme = (theme === 'light') ? 'vs' : 'vs-dark';
            window.monaco.editor.setTheme(monacoTheme);
        }

        // Esegue eventuali callback registrate per il cambio tema
        window.Nexus.registry.onThemeChangeCallbacks.forEach(callback => {
            try { callback(theme); } catch (e) { console.error(e); }
        });
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        const newTheme = (currentTheme === 'light' ? 'dark' : 'light');
        applyTheme(newTheme);
    }

    function init() {
        const initialTheme = getSavedTheme();
        applyTheme(initialTheme);

        // Bind automatico sul pulsante toggle se presente
        const toggleBtn = document.getElementById('themeToggle');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', toggleTheme);
        }
    }

    return {
        init,
        applyTheme,
        toggleTheme,
        getSavedTheme
    };
})();

window.Nexus.Toast = (function() {
    let toastTimeout = null;

    // Crea dinamicamente il contenitore toast se non presente nella pagina
    function ensureToastMarkup() {
        let toastEl = document.getElementById('toast');
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.id = 'toast';
            toastEl.className = 'toast-notification';
            toastEl.innerHTML = `
                <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <div>
                    <div class="toast-title" id="toastTitle"></div>
                    <div class="toast-desc" id="toastDesc"></div>
                </div>
            `;
            document.body.appendChild(toastEl);
        }
        return toastEl;
    }

    function show(title, description, type = 'success') {
        const toastEl = ensureToastMarkup();
        const titleEl = document.getElementById('toastTitle');
        const descEl = document.getElementById('toastDesc');

        if (titleEl) titleEl.textContent = title;
        if (descEl) descEl.textContent = description;

        // Imposta i colori in base al tipo di stato
        if (type === 'success') {
            toastEl.style.borderLeftColor = 'var(--accent-success)';
        } else if (type === 'warning') {
            toastEl.style.borderLeftColor = 'var(--accent-warning)';
        } else if (type === 'error') {
            toastEl.style.borderLeftColor = 'var(--accent-danger)';
        }

        toastEl.classList.add('show');

        if (toastTimeout) clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            toastEl.classList.remove('show');
        }, 3500);
    }

    return {
        show
    };
})();

window.Nexus.Tabs = (function() {
    function bindTabs(tabButtonsSelector, panelsSelector, activeClass = 'active') {
        const buttons = document.querySelectorAll(tabButtonsSelector);
        const panels = document.querySelectorAll(panelsSelector);

        if (buttons.length === 0) return;

        buttons.forEach((btn, index) => {
            btn.addEventListener('click', () => {
                // Rimuove la classe attiva da tutti i bottoni e pannelli
                buttons.forEach(b => b.classList.remove(activeClass));
                panels.forEach(p => p.style.display = 'none');

                // Attiva la tab selezionata
                btn.classList.add(activeClass);
                if (panels[index]) {
                    panels[index].style.display = 'block';
                }
            });
        });
    }

    return {
        bindTabs
    };
})();

window.Nexus.Auth = (function() {
    function init() {
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                window.location.href = 'nexus_learning_home.html';
            });
        }

        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                window.location.href = 'nexus_learning_home.html';
            });
        }
    }

    return {
        init
    };
})();

window.Nexus.Math = {
    triggerTypeset: function() {
        if (window.MathJax && window.MathJax.typeset) {
            window.MathJax.typeset();
        }
    }
};

/**
 * Gestore globale dei Popup Modali
 */
window.Nexus.Modal = (function() {
    function ensureModalMarkup() {
        let modalEl = document.getElementById('nexusGlobalModal');
        if (!modalEl) {
            modalEl = document.createElement('div');
            modalEl.id = 'nexusGlobalModal';
            modalEl.className = 'modal-overlay';
            modalEl.innerHTML = `
                <div class="modal-card">
                    <div class="modal-header">
                        <div class="modal-warning-icon" id="nexusModalIcon">
                            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                            </svg>
                        </div>
                        <h2 class="modal-title" id="nexusModalTitle"></h2>
                    </div>
                    <div class="modal-body" id="nexusModalBody"></div>
                    <div class="modal-actions">
                        <button class="btn btn-outline" id="nexusModalCancelBtn"></button>
                        <button class="btn btn-primary" id="nexusModalConfirmBtn"></button>
                    </div>
                </div>
            `;
            document.body.appendChild(modalEl);

            // Chiusura cliccando sull'overlay esterno
            modalEl.addEventListener('click', (e) => {
                if (e.target === modalEl) {
                    hide();
                }
            });
        }
        return modalEl;
    }

    function show(options = {}) {
        const modalEl = ensureModalMarkup();
        const titleEl = document.getElementById('nexusModalTitle');
        const bodyEl = document.getElementById('nexusModalBody');
        const cancelBtn = document.getElementById('nexusModalCancelBtn');
        const confirmBtn = document.getElementById('nexusModalConfirmBtn');

        titleEl.textContent = options.title || 'Conferma Operazione';
        bodyEl.innerHTML = options.body || '';
        cancelBtn.textContent = options.cancelText || 'Annulla';
        confirmBtn.textContent = options.confirmText || 'Conferma';

        // Gestione severità estetica (es. pulsante rosso per azioni distruttive)
        if (options.severity === 'danger') {
            confirmBtn.style.backgroundColor = 'var(--accent-danger)';
            confirmBtn.style.borderColor = 'var(--accent-danger)';
        } else {
            confirmBtn.style.backgroundColor = 'var(--primary)';
            confirmBtn.style.borderColor = 'var(--primary)';
        }

        // Sostituzione dei pulsanti per rimuovere vecchi listener registrati precedentemente
        const newCancelBtn = cancelBtn.cloneNode(true);
        const newConfirmBtn = confirmBtn.cloneNode(true);
        cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

        newCancelBtn.addEventListener('click', () => {
            hide();
            if (typeof options.onCancel === 'function') options.onCancel();
        });

        newConfirmBtn.addEventListener('click', () => {
            hide();
            if (typeof options.onConfirm === 'function') options.onConfirm();
        });

        modalEl.classList.add('show');
    }

    function hide() {
        const modalEl = document.getElementById('nexusGlobalModal');
        if (modalEl) {
            modalEl.classList.remove('show');
        }
    }

    return {
        show,
        hide
    };
})();

document.addEventListener('DOMContentLoaded', () => {
    // Inizializza automaticamente il tema e i form
    window.Nexus.Theme.init();
    window.Nexus.Auth.init();
});




// GETTING SIDEBAR E NAVBAR COME COMPONENTI

async function loadComponent(
    containerId,
    componentPath
) {

    const response =
        await fetch(componentPath);

    const html =
        await response.text();

    document
        .getElementById(containerId)
        .innerHTML =
        html;
}



// configurazione di MathJax

window.MathJax = {
            tex: {
                inlineMath: [['$', '$']],
                displayMath: [['$$', '$$']],
                processEscapes: true
            },
            options: {
                skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
            }
        };