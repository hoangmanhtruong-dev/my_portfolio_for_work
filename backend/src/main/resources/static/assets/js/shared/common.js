// Shared helpers for every page: API base URL, saved theme, scroll reveal for older pages, shared footer.
// Navigation, theme toggle and page-loading feedback live in island.js.

if (typeof API_CONFIG === 'undefined') {
    window.API_CONFIG = {
        // Local dev calls the Spring Boot server directly; production uses the current origin
        BASE_URL: (location.hostname === '127.0.0.1' || location.hostname === 'localhost' || location.protocol === 'file:')
            ? 'http://localhost:8080'
            : ''
    };
}

document.addEventListener('DOMContentLoaded', () => {
    let theme = 'dark';
    try { theme = localStorage.getItem('theme') || 'dark'; } catch { /* storage blocked: keep dark */ }
    document.documentElement.setAttribute('data-theme', theme);

    // Scroll reveal for elements using the older .reveal classes
    const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
    if (revealElements.length && 'IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) entry.target.classList.add('active');
        }), { threshold: 0.15, rootMargin: '0px 0px -50px 0px' });
        revealElements.forEach(el => observer.observe(el));
    } else {
        revealElements.forEach(el => el.classList.add('active'));
    }

    const footer = document.querySelector('[data-shared-footer]');
    if (footer) {
        footer.classList.add('shared-footer');
        footer.innerHTML = `
            <div class="shared-footer-inner">
                <p>© 2026 Hoàng Mạnh Trường · MTD Studio</p>
                <nav aria-label="Footer links">
                    <a href="/about">About</a>
                    <a href="/projects">Projects</a>
                    <a href="/studio">Studio</a>
                    <a href="/cv">CV</a>
                    <a href="mailto:truongcri0101@gmail.com">Contact</a>
                </nav>
            </div>`;
    }
});
