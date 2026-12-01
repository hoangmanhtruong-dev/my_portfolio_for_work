// CV page: Print button and the website line in the header.
(() => {
    'use strict';

    const printButton = document.querySelector('[data-cv-print]');
    if (printButton) printButton.addEventListener('click', () => window.print());

    // Show the site's own address. On a local dev host there is no public address,
    // so the line is left out of the printed copy.
    const site = document.querySelector('[data-cv-site]');
    const link = site && site.querySelector('a');
    if (link) {
        const host = location.host;
        const isLocal = !host || /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
        if (isLocal) {
            site.classList.add('cv-site-local');
        } else {
            link.href = location.origin + '/';
            link.textContent = host.replace(/^www\./, '');
        }
    }
})();
