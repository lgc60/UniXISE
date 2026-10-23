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

/**
 * Immagini degli esercizi.
 * Nei testi le immagini sono salvate come riferimento all'id della tabella
 * immagini_uploads: <img src="image:31">. Questo modulo sostituisce, in qualsiasi
 * pagina, il riferimento con il percorso reale del file (/uploads/images/<nome_file>).
 *  - resolveHtml(html): sostituzione su una stringa HTML (usata dai componenti React
 *    prima di inserire il testo nella pagina);
 *  - ensure(ids): recupera dal server i percorsi non ancora noti;
 *  - un MutationObserver risolve automaticamente ogni <img src="image:ID"> che compare
 *    nel DOM (anche se inserito da codice che non usa resolveHtml).
 */
window.Nexus.Images = (function() {
    const IMG_REF = /(<img\b[^>]*?\bsrc\s*=\s*)(["'])image:(\d+)\2/gi;
    const cache = new Map();     // id -> url (string) | null se inesistente
    const waiting = new Map();   // id -> Promise in corso
    let queue = new Set();
    let flushTimer = null;
    let flushResolvers = [];

    const PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="70" viewBox="0 0 260 70">' +
        '<rect x="1" y="1" width="258" height="68" rx="8" fill="none" stroke="#94a3b8" stroke-dasharray="6 4"/>' +
        '<text x="130" y="41" font-family="sans-serif" font-size="14" fill="#94a3b8" text-anchor="middle">Immagine non disponibile</text></svg>'
    );

    function idFromSrc(src) {
        const m = /^\s*image:(\d+)\s*$/.exec(src || '');
        return m ? Number(m[1]) : null;
    }

    function idsInHtml(html) {
        const ids = new Set();
        for (const m of String(html || '').matchAll(IMG_REF)) ids.add(Number(m[3]));
        return [...ids];
    }

    function url(id) {
        return cache.get(Number(id));
    }

    function flush() {
        flushTimer = null;
        const ids = [...queue];
        const resolvers = flushResolvers;
        queue = new Set();
        flushResolvers = [];

        fetch('/api/immagini/risolvi?ids=' + ids.join(','), { credentials: 'same-origin' })
            .then(r => (r.ok ? r.json() : { immagini: [] }))
            .catch(() => ({ immagini: [] }))
            .then(data => {
                for (const img of (data.immagini || [])) cache.set(Number(img.id), img.url);
                for (const id of ids) if (!cache.has(id)) cache.set(id, null);
            })
            .finally(() => {
                ids.forEach(id => waiting.delete(id));
                resolvers.forEach(res => res());
            });
    }

    // Recupera i percorsi degli id non ancora in cache (richieste raggruppate)
    function ensure(ids) {
        const missing = [...new Set((ids || []).map(Number))].filter(id => Number.isInteger(id) && !cache.has(id));
        if (!missing.length) return Promise.resolve();
        const pending = [];
        let batched = false;
        for (const id of missing) {
            if (waiting.has(id)) { pending.push(waiting.get(id)); continue; }
            queue.add(id);
            batched = true;
        }
        if (batched) {
            const p = new Promise(res => flushResolvers.push(res));
            for (const id of missing) if (!waiting.has(id)) waiting.set(id, p);
            pending.push(p);
            if (!flushTimer) flushTimer = setTimeout(flush, 10);
        }
        return Promise.all(pending).then(() => undefined);
    }

    // Sostituisce in una stringa HTML i riferimenti già noti; gli altri restano invariati
    function resolveHtml(html) {
        if (!html || String(html).indexOf('image:') === -1) return html;
        return String(html).replace(IMG_REF, (match, before, quote, id) => {
            const u = cache.get(Number(id));
            if (u === undefined) return match;
            const src = u === null ? PLACEHOLDER : u;
            return before + quote + src + quote + ' data-image-id=' + quote + id + quote;
        });
    }

    function applyToImg(img) {
        if (!img || img.closest('[contenteditable="true"]')) return; // l'editor gestisce da sé le sue immagini
        const id = idFromSrc(img.getAttribute('src'));
        if (id === null) return;
        img.setAttribute('data-image-id', id);
        const u = cache.get(id);
        if (u) {
            img.setAttribute('src', u);
        } else if (u === null) {
            img.setAttribute('src', PLACEHOLDER);
            img.setAttribute('alt', 'Immagine non disponibile (#' + id + ')');
        } else {
            ensure([id]).then(() => applyToImg(img));
        }
    }

    function scan(root) {
        const base = root || document;
        if (base.nodeType === 1 && base.tagName === 'IMG') { applyToImg(base); return; }
        if (base.querySelectorAll) base.querySelectorAll('img[src^="image:"]').forEach(applyToImg);
    }

    function observe() {
        scan(document);
        const observer = new MutationObserver(mutations => {
            for (const m of mutations) {
                if (m.type === 'attributes') { applyToImg(m.target); continue; }
                m.addedNodes.forEach(n => { if (n.nodeType === 1) scan(n); });
            }
        });
        observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe);
    else observe();

    return {
        resolveHtml,
        ensure,
        url,
        idsInHtml,
        scan,
        placeholder: PLACEHOLDER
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