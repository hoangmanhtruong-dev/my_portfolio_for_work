// Home page extras: the MTD Studio app list and the latest published notes.
// Featured projects are rendered by /assets/js/portfolio/portfolio.js ([data-featured]).
(() => {
    'use strict';

    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const dateFormat = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    const formatDate = iso => { const d = new Date(`${iso}T00:00:00Z`); return isNaN(d) ? '' : dateFormat.format(d); };
    const SLUG = /^[a-z0-9-]+$/;
    const APPS_SHOWN = 4;

    async function loadJson(url) {
        const response = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`${url} → ${response.status}`);
        return response.json();
    }

    async function renderStudioApps() {
        const list = document.querySelector('[data-studio-apps]');
        if (!list) return;
        try {
            const { projects } = await loadJson('/assets/data/projects.json');
            const apps = projects.filter(p => p.category === 'windows');
            const ordered = [...apps.filter(p => p.featured), ...apps.filter(p => !p.featured)].slice(0, APPS_SHOWN);
            list.innerHTML = ordered.map(p => `
                <li><a href="/projects/${encodeURIComponent(p.id)}">
                    <div><strong>${esc(p.name)}</strong><small>${esc(p.tagline)}</small></div>
                    <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                </a></li>`).join('');
        } catch (error) {
            console.warn('Studio apps unavailable', error);
        }
    }

    async function renderNotes() {
        const section = document.querySelector('[data-home-notes]');
        const list = document.querySelector('[data-home-notes-list]');
        if (!section || !list) return;
        let notes = [];
        try {
            const data = await loadJson('/assets/data/notes.json');
            notes = (Array.isArray(data) ? data : data.notes || [])
                .filter(n => n && !n.draft && SLUG.test(n.slug || ''))
                .sort((a, b) => String(b.date).localeCompare(String(a.date)))
                .slice(0, 3);
        } catch (error) {
            console.warn('Notes unavailable', error);
        }
        if (!notes.length) { section.hidden = true; return; }
        list.innerHTML = notes.map(n => `
            <li><a href="/notes/${esc(n.slug)}">
                <time datetime="${esc(n.date)}">${esc(formatDate(n.date))}</time>
                <div><strong>${esc(n.title)}</strong><span>${esc(n.summary)}</span></div>
                <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </a></li>`).join('');
        section.hidden = false;
    }

    renderStudioApps();
    renderNotes();
})();
