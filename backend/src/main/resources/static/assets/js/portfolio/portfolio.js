// Renders the project pages from /assets/data/projects.json, enriched with live
// GitHub stats from /api/github/repos when available. One script, several page modes:
//   [data-cases]            case studies (About)
//   [data-catalog]          filterable project grid (About: "rest", Projects: "all")
//   [data-featured]         first N featured projects (Home)
//   [data-project-detail]   one project, id taken from /projects/<id> (Project detail)
//   [data-now-latest], [data-journey]  About page extras
// Every project links to its own page at /projects/<id>.
(() => {
    'use strict';

    const CATEGORIES = {
        windows: { label: 'Windows app' },
        web: { label: 'Web & AI' },
        learning: { label: 'Learning' }
    };
    const FILTER_LABELS = { windows: 'Windows apps', web: 'Web & AI', learning: 'Learning' };
    const LINK_TYPES = {
        store: { label: 'Microsoft Store', icon: 'fa-brands fa-microsoft' },
        web: { label: 'Website', icon: 'fa-solid fa-arrow-up-right-from-square' },
        github: { label: 'Source code', icon: 'fa-brands fa-github' }
    };
    const MIN_STARS_SHOWN = 5;
    const SITE_NAME = 'Hoàng Mạnh Trường';

    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const $ = (selector, root = document) => root.querySelector(selector);
    const projectUrl = project => `/projects/${encodeURIComponent(project.id)}`;
    const monthName = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' });
    const formatMonth = month => {
        const [y, m] = String(month || '').split('-').map(Number);
        return y && m ? monthName.format(new Date(y, m - 1, 1)) : '';
    };
    const timeAgo = (() => {
        const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
        return iso => {
            if (!iso) return '';
            const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
            if (minutes > -60) return rtf.format(minutes, 'minute');
            const hours = Math.round(minutes / 60);
            if (hours > -24) return rtf.format(hours, 'hour');
            const days = Math.round(hours / 24);
            if (days > -30) return rtf.format(days, 'day');
            const months = Math.round(days / 30);
            return months > -12 ? rtf.format(months, 'month') : rtf.format(Math.round(months / 12), 'year');
        };
    })();

    // Card titles are real links stretched over the whole card. portfolio.css only styles the
    // older <button> version, so the equivalent rules for <a> are added once here.
    function injectLinkStyles() {
        if ($('style[data-pf-links]')) return;
        document.head.insertAdjacentHTML('beforeend', `<style data-pf-links>
            .pf-card h3 a { color: inherit; text-decoration: none; }
            .pf-card h3 a::after { content: ''; position: absolute; inset: 0; z-index: 1; }
            .pf-card h3 a:focus-visible { outline: none; }
            .pf-card:has(h3 a:focus-visible) .pf-window { outline: 2px solid var(--pf-accent); outline-offset: 3px; }
        </style>`);
    }

    // ---------- Building blocks ----------
    function windowBar(project) {
        if (project.category === 'windows') {
            return `<div class="pf-window-bar" aria-hidden="true"><span>${esc(project.name)}</span><span class="pf-window-controls"><i></i><i></i><i></i></span></div>`;
        }
        const host = project.links?.web ? new URL(project.links.web).host : `${project.repo}`;
        return `<div class="pf-window-bar" aria-hidden="true"><span class="pf-window-dots"><i></i><i></i><i></i></span><span class="pf-window-url">${esc(host)}</span></div>`;
    }

    function picture(project, eager) {
        const loading = eager ? 'eager' : 'lazy';
        const webp = project.image.replace(/\.(jpe?g|png)$/i, '.webp');
        const position = project.focus ? ` style="object-position:${esc(project.focus)}"` : '';
        return `<picture><source srcset="${esc(webp)}" type="image/webp"><img src="${esc(project.image)}" alt="Screenshot of ${esc(project.name)}" loading="${loading}" decoding="async"${position}></picture>`;
    }

    function frame(project, eager = false) {
        const fit = project.imageFit === 'contain' ? ' is-contain' : '';
        const body = project.image
            ? `<div class="pf-shot${fit}">${picture(project, eager)}</div>`
            : `<div class="pf-shot" aria-hidden="true"><div class="pf-shot-placeholder"><i class="fa-solid ${esc(project.icon || 'fa-cube')}"></i></div></div>`;
        return `<div class="pf-window">${windowBar(project)}${body}</div>`;
    }

    const linkEntries = project => Object.entries(LINK_TYPES).filter(([type]) => project.links?.[type]);

    function linkIcons(project) {
        return linkEntries(project)
            .map(([type, meta]) => `<a class="pf-icon-link" href="${esc(project.links[type])}" target="_blank" rel="noopener noreferrer" aria-label="${esc(meta.label)}: ${esc(project.name)}" title="${esc(meta.label)}"><i class="${meta.icon}"></i></a>`)
            .join('');
    }

    function linkButtons(project) {
        return linkEntries(project)
            .map(([type, meta], i) => `<a class="pf-btn pf-btn-sm${i === 0 ? ' pf-btn-primary' : ''}" href="${esc(project.links[type])}" target="_blank" rel="noopener noreferrer"><i class="${meta.icon}"></i> ${esc(meta.label)}</a>`)
            .join('');
    }

    const stars = project => (project.stats?.stars >= MIN_STARS_SHOWN ? `<span class="pf-stars"><i class="fa-regular fa-star"></i> ${project.stats.stars}</span>` : '');

    // After the first paint, re-rendered items appear immediately instead of animating again
    let firstPaint = true;
    const reveal = () => `pf-reveal${firstPaint ? '' : ' is-in'}`;

    function card(project) {
        return `
            <article class="pf-card ${reveal()}" data-category="${esc(project.category)}">
                ${frame(project)}
                <div class="pf-card-head">
                    <h3><a href="${projectUrl(project)}">${esc(project.name)}</a></h3>
                    <span class="pf-card-cat">${esc(CATEGORIES[project.category]?.label)}</span>
                </div>
                <p>${esc(project.tagline)}</p>
                <div class="pf-card-foot">
                    <div class="pf-chips">${project.tech.slice(0, 3).map(t => `<span class="pf-chip">${esc(t)}</span>`).join('')}</div>
                    <div class="pf-card-links">${stars(project)}${linkIcons(project)}</div>
                </div>
            </article>`;
    }

    function caseStudy(project) {
        const cs = project.caseStudy;
        return `
            <article class="pf-case ${reveal()}">
                <div class="pf-case-media">${frame(project, true)}</div>
                <div>
                    <p class="pf-case-meta">${esc(CATEGORIES[project.category]?.label)} · ${esc(project.tech.slice(0, 2).join(', '))}</p>
                    <h3>${esc(project.name)}</h3>
                    <p class="pf-case-tagline">${esc(project.tagline)}</p>
                    <dl>
                        <div><dt>Problem</dt><dd>${esc(cs.problem)}</dd></div>
                        <div><dt>Approach</dt><dd>${esc(cs.approach)}</dd></div>
                        <div><dt>Outcome</dt><dd>${esc(cs.outcome)}</dd></div>
                    </dl>
                    <div class="pf-actions">${linkButtons(project)}<a class="pf-btn pf-btn-sm" href="${projectUrl(project)}">Details <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a></div>
                </div>
            </article>`;
    }

    // Old links such as /about#fileflow opened a dialog; send them to the project page instead.
    function redirectLegacyHash(projects) {
        const linked = location.hash && projects.find(p => `#${p.id}` === location.hash);
        if (linked) location.replace(projectUrl(linked));
        return Boolean(linked);
    }

    // ---------- Sections ----------
    let activeFilter = 'all';

    // data-catalog="rest" skips projects already shown as case studies on the page
    function catalogProjects(projects) {
        const grid = $('[data-catalog]');
        const skipCases = grid?.dataset.catalog === 'rest' && $('[data-cases]');
        const list = projects.filter(p => !(skipCases && p.caseStudy));
        return [...list.filter(p => p.featured), ...list.filter(p => !p.featured)];
    }

    function renderCases(projects) {
        const root = $('[data-cases]');
        if (root) root.innerHTML = projects.filter(p => p.caseStudy).map(caseStudy).join('');
    }

    function renderCatalog(projects) {
        const grid = $('[data-catalog]');
        if (!grid) return;
        grid.innerHTML = catalogProjects(projects).filter(p => activeFilter === 'all' || p.category === activeFilter).map(card).join('');
    }

    function renderFeatured(projects) {
        const grid = $('[data-featured]');
        if (!grid) return;
        const limit = Number(grid.dataset.featured) || 3;
        grid.innerHTML = projects.filter(p => p.featured).slice(0, limit).map(card).join('');
    }

    function setupFilters(projects) {
        const filters = $('[data-filters]');
        if (!filters) return;
        const list = catalogProjects(projects);
        const counts = list.reduce((acc, p) => ({ ...acc, [p.category]: (acc[p.category] || 0) + 1 }), {});
        const options = [['all', 'All', list.length], ...Object.keys(FILTER_LABELS).filter(k => counts[k]).map(k => [k, FILTER_LABELS[k], counts[k]])];
        filters.innerHTML = options.map(([key, label, n]) =>
            `<button class="pf-filter" type="button" data-filter="${key}" aria-pressed="${key === activeFilter}">${esc(label)}<span>${n}</span></button>`).join('');
        filters.addEventListener('click', event => {
            const button = event.target.closest('[data-filter]');
            if (!button) return;
            activeFilter = button.dataset.filter;
            filters.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
            renderCatalog(projects);
            observe($('[data-catalog]'));
        });
    }

    // "Now" strip: the project with the most recent push, straight from GitHub
    function renderNow(projects) {
        const slot = $('[data-now-latest]');
        if (!slot) return;
        const latest = projects.filter(p => p.stats?.pushedAt).sort((a, b) => b.stats.pushedAt.localeCompare(a.stats.pushedAt))[0];
        if (!latest) return;
        slot.innerHTML = `<span class="pf-live-dot" aria-hidden="true"></span><span>Shipping <a href="${projectUrl(latest)}" style="text-decoration:none"><strong>${esc(latest.name)}</strong></a> <small>· ${esc(timeAgo(latest.stats.pushedAt))}</small></span>`;
    }

    function renderJourney(projects) {
        const root = $('[data-journey]');
        if (!root) return;
        const byMonth = {};
        projects.forEach(p => { (byMonth[p.started] ||= []).push(p.name); });
        const steps = Object.keys(byMonth).sort().map(month => {
            return `<li class="pf-step pf-reveal"><time datetime="${esc(month)}">${esc(formatMonth(month))}</time><div><h3>Started ${byMonth[month].length} project${byMonth[month].length > 1 ? 's' : ''}</h3><p>${esc(byMonth[month].join(', '))}</p></div></li>`;
        });
        root.insertAdjacentHTML('beforeend', steps.join(''));
    }

    // ---------- Project detail (/projects/<id>) ----------
    function detailId() {
        const match = location.pathname.match(/^\/projects\/([a-z0-9-]+)\/?$/);
        return match ? match[1] : '';
    }

    function setMeta(title, description) {
        document.title = title;
        const set = (selector, value) => { const el = $(selector); if (el) el.setAttribute('content', value); };
        set('meta[name="description"]', description);
        set('meta[property="og:title"]', title);
        set('meta[property="og:description"]', description);
    }

    // apps.json lists apps that have their own privacy/support pages. Its shape is
    // [{id, privacy}] or {apps: [...]}; a missing file simply means "no app pages".
    async function loadAppPages() {
        try {
            const data = await loadJson('/assets/data/apps.json');
            const list = Array.isArray(data) ? data : (data?.apps || []);
            return new Set(list.filter(app => app && app.privacy === true).map(app => app.id));
        } catch {
            return new Set();
        }
    }

    function detailStats(project) {
        const s = project.stats;
        if (!s) return '';
        const items = [];
        if (s.pushedAt) items.push(`<span><i class="fa-solid fa-code-commit" aria-hidden="true"></i> Updated <time datetime="${esc(s.pushedAt)}">${esc(timeAgo(s.pushedAt))}</time></span>`);
        if (s.language) items.push(`<span><i class="fa-solid fa-code" aria-hidden="true"></i> ${esc(s.language)}</span>`);
        if (s.stars >= MIN_STARS_SHOWN) items.push(`<span><i class="fa-regular fa-star" aria-hidden="true"></i> ${s.stars} stars</span>`);
        return items.join('');
    }

    function moreProjects(project, projects) {
        const others = projects.filter(p => p.id !== project.id);
        const same = others.filter(p => p.category === project.category);
        const rest = others.filter(p => p.category !== project.category);
        return [...same, ...rest].slice(0, 3);
    }

    function renderDetail(root, project, projects, appPages) {
        const category = CATEGORIES[project.category]?.label || '';
        const started = formatMonth(project.started);
        const cs = project.caseStudy;
        const links = linkEntries(project).map(([type, meta]) =>
            `<li><a href="${esc(project.links[type])}" target="_blank" rel="noopener noreferrer"><i class="${meta.icon}" aria-hidden="true"></i><span>${esc(meta.label)}</span><i class="fa-solid fa-arrow-up-right pd-ext" aria-hidden="true"></i></a></li>`).join('');
        const appLinks = appPages.has(project.id)
            ? `<div class="pd-aside-block"><h2 class="pd-label">App pages</h2><ul class="pd-links">
                    <li><a href="/apps/${esc(project.id)}/privacy"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i><span>Privacy policy</span><i class="fa-solid fa-arrow-right pd-ext" aria-hidden="true"></i></a></li>
                    <li><a href="/apps/${esc(project.id)}/support"><i class="fa-solid fa-life-ring" aria-hidden="true"></i><span>Support</span><i class="fa-solid fa-arrow-right pd-ext" aria-hidden="true"></i></a></li>
               </ul></div>`
            : '';

        root.innerHTML = `
            <article class="pd" aria-labelledby="pd-title">
                <div class="pf-container">
                    <nav class="pd-crumbs" aria-label="Breadcrumb">
                        <ol><li><a href="/projects">Projects</a></li><li aria-current="page">${esc(project.name)}</li></ol>
                    </nav>
                    <header class="pd-head pf-reveal">
                        <p class="pf-case-meta">${esc(category)}${started ? ` · Started ${esc(started)}` : ''}</p>
                        <h1 id="pd-title">${esc(project.name)}</h1>
                        <p class="pd-tagline">${esc(project.tagline)}</p>
                        <div class="pd-stats" data-detail-stats>${detailStats(project)}</div>
                        ${links ? `<div class="pf-actions">${linkButtons(project)}</div>` : ''}
                    </header>
                    <div class="pd-shot pf-reveal">${frame(project, true)}</div>

                    <div class="pd-body">
                        <div class="pd-main">
                            <section class="pd-block pf-reveal" data-island-label="Overview" aria-labelledby="pd-overview">
                                <h2 id="pd-overview">Overview</h2>
                                <p>${esc(project.description)}</p>
                            </section>
                            ${cs ? `
                            <section class="pd-block pf-reveal" data-island-label="Case study" aria-labelledby="pd-case">
                                <h2 id="pd-case">Case study</h2>
                                <dl class="pd-case">
                                    <div><dt>Problem</dt><dd>${esc(cs.problem)}</dd></div>
                                    <div><dt>Approach</dt><dd>${esc(cs.approach)}</dd></div>
                                    <div><dt>Outcome</dt><dd>${esc(cs.outcome)}</dd></div>
                                </dl>
                            </section>` : ''}
                            <section class="pd-block pf-reveal" data-island-label="Highlights" aria-labelledby="pd-highlights">
                                <h2 id="pd-highlights">Highlights</h2>
                                <ul class="pf-highlights">${project.highlights.map(h => `<li><i class="fa-solid fa-check" aria-hidden="true"></i><span>${esc(h)}</span></li>`).join('')}</ul>
                            </section>
                        </div>
                        <aside class="pd-aside pf-reveal" aria-label="Project facts">
                            <div class="pd-aside-block">
                                <h2 class="pd-label">Built with</h2>
                                <div class="pf-chips">${project.tech.map(t => `<span class="pf-chip">${esc(t)}</span>`).join('')}</div>
                            </div>
                            ${links ? `<div class="pd-aside-block"><h2 class="pd-label">Links</h2><ul class="pd-links">${links}</ul></div>` : ''}
                            ${appLinks}
                            <div class="pd-aside-block">
                                <h2 class="pd-label">Details</h2>
                                <dl class="pd-facts">
                                    <div><dt>Category</dt><dd>${esc(category)}</dd></div>
                                    ${started ? `<div><dt>Started</dt><dd>${esc(started)}</dd></div>` : ''}
                                    <div><dt>Repository</dt><dd>${esc(project.repo)}</dd></div>
                                </dl>
                            </div>
                        </aside>
                    </div>
                </div>
            </article>

            <section class="pf-section pd-more" data-island-label="More projects" aria-labelledby="pd-more-title">
                <div class="pf-container">
                    <header class="pf-section-head pf-reveal">
                        <div>
                            <span class="pf-kicker">More projects</span>
                            <h2 id="pd-more-title">Keep exploring</h2>
                        </div>
                        <a class="pf-btn pf-btn-sm" href="/projects">All projects <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                    </header>
                    <div class="pf-grid">${moreProjects(project, projects).map(card).join('')}</div>
                </div>
            </section>`;
        setMeta(`${project.name} — ${SITE_NAME}`, `${project.tagline} ${project.description}`.slice(0, 300));
    }

    function renderDetailNotFound(root, id) {
        setMeta(`Project not found — ${SITE_NAME}`, 'This project could not be found. See all projects by Hoàng Mạnh Trường.');
        root.innerHTML = `
            <section class="pd-missing" aria-labelledby="pd-missing-title">
                <div class="pf-container">
                    <nav class="pd-crumbs" aria-label="Breadcrumb"><ol><li><a href="/projects">Projects</a></li><li aria-current="page">Not found</li></ol></nav>
                    <span class="pf-kicker">Project not found</span>
                    <h1 id="pd-missing-title">There's no project called “${esc(id || 'this')}”.</h1>
                    <p>It may have been renamed, or the link has a typo. Everything I've built is listed on the Projects page.</p>
                    <div class="pf-actions">
                        <a class="pf-btn pf-btn-primary" href="/projects">See all projects <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                        <a class="pf-btn" href="/">Home</a>
                    </div>
                </div>
            </section>`;
    }

    // ---------- Reveal on scroll ----------
    let io = null;
    function observe(scope = document) {
        const items = scope.querySelectorAll('.pf-reveal:not(.is-in)');
        if (!io) { items.forEach(el => el.classList.add('is-in')); return; }
        items.forEach(el => io.observe(el));
    }
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        io = new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
        }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    }

    // ---------- Boot ----------
    async function loadJson(url) {
        const response = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(`${url} → ${response.status}`);
        return response.json();
    }

    async function init() {
        document.documentElement.classList.remove('no-js');
        injectLinkStyles();
        observe();
        const detailRoot = $('[data-project-detail]');
        let projects = [];
        try {
            projects = (await loadJson('/assets/data/projects.json')).projects;
        } catch (error) {
            console.error('Could not load projects', error);
            document.querySelectorAll('[data-catalog], [data-cases], [data-featured], [data-project-detail]').forEach(el => {
                el.innerHTML = '<p class="pf-container" style="color:var(--pf-muted)">Projects could not be loaded. Please refresh the page.</p>';
            });
            return;
        }
        if (redirectLegacyHash(projects)) return;

        let detail = null;
        let appPages = new Set();
        if (detailRoot) {
            const id = detailId();
            detail = projects.find(p => p.id === id);
            if (!detail) { renderDetailNotFound(detailRoot, id); return; }
            appPages = await loadAppPages();
            renderDetail(detailRoot, detail, projects, appPages);
        }

        const render = () => { renderCases(projects); renderCatalog(projects); renderFeatured(projects); renderNow(projects); observe(); };
        setupFilters(projects);
        render();
        renderJourney(projects);
        observe();
        firstPaint = false;

        // Live stats are a bonus: the page is complete without them
        try {
            const repos = await loadJson('/api/github/repos');
            const byName = new Map(repos.map(r => [r.name, r]));
            projects.forEach(p => { p.stats = byName.get(p.repo); });
            render();
            if (detail) {
                const slot = $('[data-detail-stats]');
                if (slot) slot.innerHTML = detailStats(detail);
                const grid = $('.pd-more .pf-grid');
                if (grid) grid.innerHTML = moreProjects(detail, projects).map(card).join('');
            }
        } catch (error) {
            console.warn('GitHub stats unavailable', error);
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
