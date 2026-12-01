// Dynamic Island navigation shared by every page.
// Markup: <nav data-island> with plain fallback links.
// States: compact · expanded · search · toast · loading
//   A  Command palette (Ctrl/Cmd+K or "/")      B  Online/asleep status from Hanoi time
//   C  Island-driven page loading + view transitions   D  On-this-page section list + back to top
//   E  Live GitHub activity (latest push)        F  Split island while reading + notifying
// Public API: window.Island.toast(message, iconClass, href?)
(() => {
    'use strict';

    const NAV = [
        { label: 'Home', href: '/', icon: 'fa-solid fa-house', match: p => p === '/' || p === '/index.html' },
        { label: 'About', href: '/about', icon: 'fa-solid fa-user', match: p => p.startsWith('/about') || p.endsWith('/about.html') },
        { label: 'Projects', href: '/projects', icon: 'fa-solid fa-grip', match: p => p.startsWith('/projects') || /\/project(s)?\.html$/.test(p) },
        { label: 'Studio', href: '/studio', icon: 'fa-solid fa-cube', match: p => p.startsWith('/studio') || p.startsWith('/apps/') || p.includes('/pages/studio/') },
        { label: 'CV', href: '/cv', icon: 'fa-solid fa-file-lines', match: p => p.startsWith('/cv') || p.endsWith('/cv.html') },
        { label: 'Notes', href: '/notes', icon: 'fa-solid fa-pen-nib', match: p => p.startsWith('/notes') || p.includes('/pages/notes/') }
    ];
    const LINKS = {
        github: 'https://github.com/hoangmanhtruong-dev',
        gitranks: 'https://gitranks.com/profile/hoangmanhtruong-dev',
        email: 'truongcri0101@gmail.com',
        cvPdf: '/assets/files/HoangManhTruong-CV.pdf'
    };
    const TOAST_MS = 2400;
    const ACTIVITY_MS = 4200;
    const ACTIVITY_DELAY_MS = 3500;
    const AWAKE_FROM = 7, AWAKE_UNTIL = 23; // Hanoi hours considered "online"

    const nav = document.querySelector('[data-island]');
    if (!nav) return;

    const path = location.pathname;
    const current = NAV.find(item => item.match(path));
    const pageName = current?.label || document.title.split(/[·|—–]/)[0].trim() || 'Home';
    const canHover = matchMedia('(hover: hover) and (pointer: fine)');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const hanoiTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false });
    const hanoiHour = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: 'numeric', hour12: false });
    const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const fold = value => String(value).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
    const ring = cls => `<svg class="island-ring ${cls}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle class="island-ring-bar" cx="12" cy="12" r="9" pathLength="100"/></svg>`;

    // Sections on this page (D) — the element needs an id so it can be linked
    const sections = [...document.querySelectorAll('[data-island-label]')];
    sections.forEach((section, i) => { if (!section.id) section.id = `section-${i + 1}`; });

    // ---------- Build ----------
    nav.setAttribute('aria-label', 'Main navigation');
    nav.className = 'island';
    const fade = document.createElement('div');
    fade.className = 'island-fade';
    fade.setAttribute('aria-hidden', 'true');
    nav.before(fade);

    nav.innerHTML = `
        <div class="island-shell">
            <button class="island-view island-compact" type="button" aria-expanded="false" aria-controls="island-menu">
                <span class="island-mark" aria-hidden="true">M<i class="island-status-dot"></i></span>
                <span class="island-label">${esc(pageName)}</span>
                <span class="island-trail" aria-hidden="true"><time class="island-clock" data-clock></time>${ring('')}</span>
                <span class="sr-only">Open navigation menu</span>
            </button>

            <div class="island-view island-expanded" id="island-menu">
                <div class="island-row">
                    <a class="island-brand" href="/"><span class="island-mark" aria-hidden="true">M</span><span>MTD Studio</span></a>
                    <ul class="island-links">
                        ${NAV.map(item => `<li><a href="${item.href}"${item === current ? ' aria-current="page"' : ''}><i class="${item.icon}" aria-hidden="true"></i>${esc(item.label)}</a></li>`).join('')}
                    </ul>
                    <div class="island-tools">
                        <span class="island-time" data-status-text></span>
                        <button class="island-icon" type="button" data-open-search aria-label="Search (Ctrl+K)" title="Search · Ctrl K"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></button>
                        <button class="island-icon" type="button" data-theme-toggle><i aria-hidden="true"></i></button>
                        <a class="island-icon" href="${LINKS.github}" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><i class="fa-brands fa-github" aria-hidden="true"></i></a>
                    </div>
                </div>
                ${sections.length ? `
                <div class="island-toc" role="navigation" aria-label="On this page">
                    <span class="island-toc-label">On this page</span>
                    <button type="button" class="island-chip" data-top><i class="fa-solid fa-arrow-up" aria-hidden="true"></i> Top</button>
                    ${sections.map(s => `<a class="island-chip" href="#${esc(s.id)}" data-section="${esc(s.id)}">${esc(s.dataset.islandLabel)}</a>`).join('')}
                </div>` : ''}
            </div>

            <div class="island-view island-search" role="dialog" aria-label="Search the site">
                <div class="island-search-bar">
                    <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
                    <input type="text" placeholder="Search pages, projects, actions…" autocomplete="off" spellcheck="false"
                           role="combobox" aria-expanded="true" aria-controls="island-results" aria-autocomplete="list">
                    <kbd>esc</kbd>
                </div>
                <ul class="island-results" id="island-results" role="listbox" aria-label="Results"></ul>
            </div>

            <a class="island-view island-toast" role="status" aria-live="polite"><i aria-hidden="true"></i><span></span></a>

            <div class="island-view island-loading" aria-hidden="true">
                <span class="island-mark">M</span><span class="island-loading-text"></span><span class="island-loading-bar"></span>
            </div>
        </div>
        <div class="island-bubble" aria-hidden="true">${ring('island-ring-solo')}</div>`;
    nav.classList.add('is-ready');

    const shell = nav.querySelector('.island-shell');
    const compact = nav.querySelector('.island-compact');
    const label = nav.querySelector('.island-label');
    const input = nav.querySelector('.island-search input');
    const results = nav.querySelector('.island-results');
    const views = {
        compact,
        expanded: nav.querySelector('.island-expanded'),
        search: nav.querySelector('.island-search'),
        toast: nav.querySelector('.island-toast'),
        loading: nav.querySelector('.island-loading')
    };

    // ---------- State & morph ----------
    let state = 'compact';
    let toastTimer = 0;
    let leaveTimer = 0;
    let pointerInside = false;
    let reading = false;

    function measure() {
        const view = views[state];
        shell.style.width = `${view.offsetWidth}px`;
        shell.style.height = `${view.offsetHeight}px`;
        nav.style.setProperty('--island-radius', `${Math.min(view.offsetHeight / 2, 26)}px`);
    }

    function setState(next, { focus = false } = {}) {
        if (next !== 'toast') clearTimeout(toastTimer);
        state = next;
        nav.dataset.state = next;
        Object.entries(views).forEach(([name, view]) => { view.inert = name !== next; });
        compact.setAttribute('aria-expanded', String(next === 'expanded' || next === 'search'));
        // F: while a notification covers the island, reading progress moves to a separate bubble
        nav.classList.toggle('is-split', reading && (next === 'toast' || next === 'loading'));
        measure();
        if (focus && next === 'expanded') views.expanded.querySelector('a, button')?.focus({ preventScroll: true });
        if (focus && next === 'compact') compact.focus({ preventScroll: true });
    }

    const expand = (options) => { clearTimeout(leaveTimer); if (state === 'compact') setState('expanded', options); };
    const collapse = (options) => { if (state === 'expanded' || state === 'search') setState('compact', options); };

    compact.addEventListener('click', () => expand({ focus: true }));
    nav.addEventListener('pointerenter', event => {
        pointerInside = true;
        if (canHover.matches && event.pointerType === 'mouse') expand();
    });
    nav.addEventListener('pointerleave', event => {
        pointerInside = false;
        if (event.pointerType !== 'mouse' || state !== 'expanded') return;
        leaveTimer = setTimeout(() => { if (!nav.contains(document.activeElement)) collapse(); }, 320);
    });
    nav.addEventListener('keydown', event => {
        if (event.key === 'Escape' && (state === 'expanded' || state === 'search')) { event.preventDefault(); collapse({ focus: true }); }
    });
    nav.addEventListener('focusout', event => {
        if (!nav.contains(event.relatedTarget) && !pointerInside && state === 'expanded') collapse();
    });
    document.addEventListener('pointerdown', event => { if (!nav.contains(event.target)) collapse(); });

    // ---------- Toast / activity ----------
    function toast(message, icon = 'fa-solid fa-check', href = null, duration = TOAST_MS) {
        if (state === 'search' || state === 'loading') return;
        const view = views.toast;
        view.querySelector('i').className = icon;
        view.querySelector('span').textContent = message;
        if (href) view.setAttribute('href', href); else view.removeAttribute('href');
        view.classList.toggle('is-link', Boolean(href));
        setState('toast');
        toastTimer = setTimeout(() => setState(pointerInside && canHover.matches ? 'expanded' : 'compact'), duration);
    }
    window.Island = { toast };

    // ---------- Theme ----------
    const themeButton = nav.querySelector('[data-theme-toggle]');
    const isDark = () => document.documentElement.getAttribute('data-theme') !== 'light';
    function paintThemeButton() {
        themeButton.querySelector('i').className = isDark() ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        themeButton.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
    }
    function toggleTheme() {
        const next = isDark() ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch { /* private mode: theme just won't persist */ }
        paintThemeButton();
        toast(next === 'light' ? 'Light mode on' : 'Dark mode on', next === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon');
    }
    themeButton.addEventListener('click', toggleTheme);
    paintThemeButton();

    // ---------- Copy email ----------
    function copyEmail() {
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(LINKS.email).then(() => toast(`Copied ${LINKS.email}`, 'fa-regular fa-copy')).catch(() => {});
    }
    document.addEventListener('click', event => {
        if (event.target.closest('a[href^="mailto:"]')) copyEmail();
    });

    // ---------- B: clock + status (Hanoi) ----------
    function tick() {
        const now = new Date();
        const hour = Number(hanoiHour.format(now)) % 24;
        const awake = hour >= AWAKE_FROM && hour < AWAKE_UNTIL;
        nav.classList.toggle('is-asleep', !awake);
        nav.querySelectorAll('[data-clock]').forEach(el => { el.textContent = hanoiTime.format(now); el.dateTime = now.toISOString(); });
        const status = nav.querySelector('[data-status-text]');
        status.innerHTML = `<i class="island-status-dot" aria-hidden="true"></i><small>Hanoi</small> ${esc(hanoiTime.format(now))}`;
        status.title = awake ? 'Usually online at this hour in Hanoi' : 'Probably asleep — it is night in Hanoi';
        compact.title = `${hanoiTime.format(now)} in Hanoi · ${awake ? 'online' : 'probably asleep'}`;
    }
    tick();
    setInterval(tick, 15000);

    // ---------- Reading progress + current section ----------
    let ticking = false;
    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const max = document.documentElement.scrollHeight - innerHeight;
            const pct = max > 0 ? Math.min(100, Math.max(0, (scrollY / max) * 100)) : 0;
            nav.style.setProperty('--island-progress', String(100 - pct));
            reading = pct > 2;
            nav.classList.toggle('is-reading', reading);
            nav.classList.toggle('is-split', reading && (state === 'toast' || state === 'loading'));
            ticking = false;
        });
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    function setLabel(text) {
        if (label.textContent === text) return;
        label.textContent = text;
        label.classList.remove('is-swapping');
        void label.offsetWidth; // restart the animation
        label.classList.add('is-swapping');
        if (state === 'compact') measure();
    }

    if (sections.length && 'IntersectionObserver' in window) {
        const visible = new Set();
        const chips = nav.querySelectorAll('[data-section]');
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
            const active = sections.find(section => visible.has(section));
            setLabel(active ? active.dataset.islandLabel : pageName);
            chips.forEach(chip => chip.classList.toggle('is-active', chip.dataset.section === active?.id));
        }, { rootMargin: '-40% 0px -55% 0px' });
        sections.forEach(section => observer.observe(section));
    }

    // ---------- D: on-this-page navigation ----------
    function scrollToTarget(target) {
        target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
        collapse();
    }
    nav.querySelector('[data-top]')?.addEventListener('click', () => {
        scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        collapse();
    });
    nav.querySelectorAll('[data-section]').forEach(chip => chip.addEventListener('click', event => {
        const target = document.getElementById(chip.dataset.section);
        if (!target) return;
        event.preventDefault();
        history.replaceState(null, '', `#${target.id}`);
        scrollToTarget(target);
    }));

    // ---------- C: island-driven page loading ----------
    const supportsViewTransitions = 'onpagereveal' in window || CSS.supports?.('view-transition-name: none');
    function showLoading(text) {
        views.loading.querySelector('.island-loading-text').textContent = text;
        setState('loading');
    }
    function labelFor(url) {
        const item = NAV.find(n => n.match(url.pathname));
        if (url.pathname.startsWith('/projects/')) return 'Opening project';
        return item ? `Opening ${item.label}` : 'Loading';
    }
    document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a[href]');
        if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
        const url = new URL(link.href, location.href);
        if (url.origin !== location.origin || /\.(pdf|zip|png|jpe?g|webp)$/i.test(url.pathname)) return;
        if (url.pathname === location.pathname && url.search === location.search) return; // same page / hash link
        showLoading(labelFor(url)); // navigation continues normally; the island shows progress meanwhile
    });
    // Coming back through the back/forward cache: reset the island
    addEventListener('pageshow', event => { if (event.persisted) setState('compact'); });
    nav.classList.toggle('has-view-transitions', Boolean(supportsViewTransitions));

    // ---------- A: command palette ----------
    let catalog = null;
    let activeIndex = 0;
    let shown = [];

    async function loadJson(url) {
        try { const r = await fetch(url, { headers: { Accept: 'application/json' } }); return r.ok ? r.json() : null; } catch { return null; }
    }
    async function buildCatalog() {
        if (catalog) return catalog;
        const [projects, notes] = await Promise.all([loadJson('/assets/data/projects.json'), loadJson('/assets/data/notes.json')]);
        const go = href => () => { showLoading(labelFor(new URL(href, location.href))); location.href = href; };
        catalog = [
            ...NAV.map(n => ({ group: 'Pages', title: n.label, icon: n.icon, run: go(n.href), keywords: n.href })),
            ...sections.map(s => ({ group: 'On this page', title: s.dataset.islandLabel, icon: 'fa-solid fa-hashtag', run: () => scrollToTarget(s) })),
            ...((projects?.projects) || []).map(p => ({ group: 'Projects', title: p.name, hint: p.tagline, icon: 'fa-solid fa-cube', run: go(`/projects/${p.id}`), keywords: `${p.tech.join(' ')} ${p.category}` })),
            ...((Array.isArray(notes) ? notes : notes?.notes) || []).filter(n => !n.draft).map(n => ({ group: 'Notes', title: n.title, hint: n.summary, icon: 'fa-solid fa-pen-nib', run: go(`/notes/${n.slug}`) })),
            { group: 'Actions', title: 'Copy email address', hint: LINKS.email, icon: 'fa-regular fa-copy', run: () => { setState('compact'); copyEmail(); }, keywords: 'contact mail' },
            { group: 'Actions', title: isDark() ? 'Switch to light mode' : 'Switch to dark mode', icon: 'fa-solid fa-circle-half-stroke', run: () => { setState('compact'); toggleTheme(); }, keywords: 'theme dark light' },
            { group: 'Actions', title: 'Download CV (PDF)', icon: 'fa-solid fa-file-arrow-down', run: () => { setState('compact'); window.open(LINKS.cvPdf, '_blank', 'noopener'); }, keywords: 'resume' },
            { group: 'Actions', title: 'Open GitHub profile', icon: 'fa-brands fa-github', run: () => { setState('compact'); window.open(LINKS.github, '_blank', 'noopener'); }, keywords: 'code repositories' },
            { group: 'Actions', title: 'Open GitRanks profile', icon: 'fa-solid fa-ranking-star', run: () => { setState('compact'); window.open(LINKS.gitranks, '_blank', 'noopener'); }, keywords: 'rank stats' },
            { group: 'Actions', title: 'Back to top', icon: 'fa-solid fa-arrow-up', run: () => { setState('compact'); scrollTo({ top: 0, behavior: 'smooth' }); } }
        ];
        return catalog;
    }

    function renderResults() {
        const q = fold(input.value.trim());
        const terms = q.split(/\s+/).filter(Boolean);
        shown = (catalog || []).filter(item => {
            const hay = fold(`${item.title} ${item.hint || ''} ${item.keywords || ''} ${item.group}`);
            return terms.every(t => hay.includes(t));
        }).slice(0, q ? 9 : 8);
        activeIndex = Math.min(activeIndex, Math.max(0, shown.length - 1));
        let lastGroup = '';
        results.innerHTML = shown.length ? shown.map((item, i) => {
            const head = item.group !== lastGroup ? `<li class="island-result-group" role="presentation">${esc(item.group)}</li>` : '';
            lastGroup = item.group;
            return `${head}<li class="island-result" role="option" id="island-opt-${i}" data-index="${i}" aria-selected="${i === activeIndex}">
                <i class="${item.icon}" aria-hidden="true"></i><span><strong>${esc(item.title)}</strong>${item.hint ? `<small>${esc(item.hint)}</small>` : ''}</span></li>`;
        }).join('') : `<li class="island-result-empty" role="presentation">No results for “${esc(input.value.trim())}”</li>`;
        input.setAttribute('aria-activedescendant', shown.length ? `island-opt-${activeIndex}` : '');
        measure();
    }

    async function openSearch() {
        clearTimeout(leaveTimer);
        catalog = null; // rebuild so the theme action label is current
        setState('search');
        input.value = '';
        activeIndex = 0;
        results.innerHTML = '<li class="island-result-empty" role="presentation">Loading…</li>';
        measure();
        input.focus({ preventScroll: true });
        await buildCatalog();
        if (state === 'search') renderResults();
    }

    function runActive() {
        const item = shown[activeIndex];
        if (item) item.run();
    }

    nav.querySelector('[data-open-search]').addEventListener('click', openSearch);
    input.addEventListener('input', () => { activeIndex = 0; renderResults(); });
    input.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown') { event.preventDefault(); activeIndex = (activeIndex + 1) % Math.max(shown.length, 1); renderResults(); results.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); activeIndex = (activeIndex - 1 + shown.length) % Math.max(shown.length, 1); renderResults(); results.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }
        else if (event.key === 'Enter') { event.preventDefault(); runActive(); }
    });
    results.addEventListener('click', event => {
        const option = event.target.closest('[data-index]');
        if (!option) return;
        activeIndex = Number(option.dataset.index);
        runActive();
    });
    results.addEventListener('pointermove', event => {
        const option = event.target.closest('[data-index]');
        if (!option || Number(option.dataset.index) === activeIndex) return;
        activeIndex = Number(option.dataset.index);
        results.querySelectorAll('[aria-selected]').forEach(el => el.setAttribute('aria-selected', String(Number(el.dataset.index) === activeIndex)));
        input.setAttribute('aria-activedescendant', `island-opt-${activeIndex}`);
    });
    document.addEventListener('keydown', event => {
        const typing = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
        if ((event.key === 'k' || event.key === 'K') && (event.ctrlKey || event.metaKey)) { event.preventDefault(); state === 'search' ? collapse() : openSearch(); }
        else if (event.key === '/' && !typing && state !== 'search') { event.preventDefault(); openSearch(); }
    });

    // ---------- E: live GitHub activity ----------
    function scheduleActivity() {
        let shownBefore = false;
        try { shownBefore = sessionStorage.getItem('island-activity') === '1'; } catch { /* ignore */ }
        if (shownBefore) return;
        setTimeout(async () => {
            if (state !== 'compact' || reading || pointerInside || document.hidden) return;
            const [repos, data] = await Promise.all([loadJson('/api/github/repos'), loadJson('/assets/data/projects.json')]);
            const latest = (repos || []).filter(r => r.pushedAt).sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))[0];
            if (!latest || state !== 'compact' || reading) return;
            const project = (data?.projects || []).find(p => p.repo === latest.name);
            const ago = timeAgo(latest.pushedAt);
            toast(`Pushed to ${project?.name || latest.name} · ${ago}`, 'fa-solid fa-code-commit', project ? `/projects/${project.id}` : latest.htmlUrl, ACTIVITY_MS);
            try { sessionStorage.setItem('island-activity', '1'); } catch { /* ignore */ }
        }, ACTIVITY_DELAY_MS);
    }
    function timeAgo(iso) {
        const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
        const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
        if (minutes > -60) return rtf.format(minutes, 'minute');
        const hours = Math.round(minutes / 60);
        if (hours > -24) return rtf.format(hours, 'hour');
        return rtf.format(Math.round(hours / 24), 'day');
    }
    scheduleActivity();

    // ---------- Sizing ----------
    setState('compact');
    document.fonts?.ready.then(measure);
    addEventListener('resize', measure);
})();
