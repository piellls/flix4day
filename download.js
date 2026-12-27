(() => {
  'use strict';

  const platforms = {android:'Android', ios:'iPhone'};
  const buttons = [...document.querySelectorAll('[data-install-platform]')];
  const dialog = document.querySelector('#install-help');
  const dialogTitle = document.querySelector('#install-help-title');
  const dialogContent = document.querySelector('#install-help-content');
  const status = document.querySelector('#install-status');
  const links = {android:'', ios:''};
  let returnFocus = null;

  function safeDownloadURL(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value.trim(), window.location.origin);
      const local = url.origin === window.location.origin;
      if (url.username || url.password || (!local && url.protocol !== 'https:')) return '';
      if (!['https:', 'http:'].includes(url.protocol)) return '';
      return url.href;
    } catch { return ''; }
  }

  function updateButtons() {
    buttons.forEach(button => {
      const platform = button.dataset.installPlatform;
      if (!platforms[platform]) return;
      const label = button.querySelector('[data-install-label]');
      if (label) label.textContent = button.dataset.storeName || (links[platform] ? `Download for ${platforms[platform]}` : `${platforms[platform]} app`);
      button.setAttribute('aria-label', links[platform] ? `Download Flix4day for ${platforms[platform]}` : `Flix4day for ${platforms[platform]} — coming soon`);
      if (links[platform]) button.removeAttribute('aria-haspopup');
      else button.setAttribute('aria-haspopup', 'dialog');
    });
    Object.keys(platforms).forEach(platform => {
      const availability = document.querySelector(`#${platform}-availability`);
      if (availability) availability.textContent = links[platform] ? 'Ready to download' : 'Coming soon';
    });
  }

  function showAvailability(platform, source) {
    const name = platforms[platform];
    if (!name || !dialog || !dialogTitle || !dialogContent) return;
    dialogTitle.textContent = `Flix4day for ${name}`;
    const text = document.createElement('p');
    text.textContent = `The ${name} app download is coming soon. You can keep exploring movies, TV shows, and your favorites on the Flix4day website.`;
    dialogContent.replaceChildren(text);
    returnFocus = source;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
      dialog.hidden = false;
      dialog.querySelector('[data-close-install]')?.focus();
    }
  }

  function closeDialog() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    returnFocus?.focus();
  }

  // Native download destinations are supplied later in app-downloads.json.
  // Empty destinations show availability; they never start a pretend download.
  const configReady = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch('./app-downloads.json', {
        cache:'no-store', credentials:'same-origin', signal:controller.signal,
        headers:{Accept:'application/json'}
      });
      if (!response.ok) return;
      const config = await response.json();
      Object.keys(links).forEach(platform => { links[platform] = safeDownloadURL(config?.[platform]); });
    } catch { /* The finished page remains usable before download links are added. */ }
    finally { clearTimeout(timeout); updateButtons(); }
  })();

  updateButtons();
  buttons.forEach(button => {
    button.addEventListener('click', async () => {
      const platform = button.dataset.installPlatform;
      if (!platforms[platform] || button.dataset.busy) return;
      button.dataset.busy = 'true';
      button.setAttribute('aria-busy', 'true');
      try {
        await configReady;
        if (links[platform]) {
          if (status) status.textContent = `Opening the ${platforms[platform]} download…`;
          window.location.assign(links[platform]);
        } else showAvailability(platform, button);
      } finally {
        delete button.dataset.busy;
        button.removeAttribute('aria-busy');
      }
    });
  });

  document.querySelectorAll('[data-install-primary]').forEach(button => {
    if (button.tagName === 'A') return;
    button.addEventListener('click', () => {
      document.querySelector('#download-options')?.scrollIntoView({
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'
      });
    });
  });

  document.querySelectorAll('[data-close-install]').forEach(button => button.addEventListener('click', closeDialog));
  dialog?.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDialog();
  });
  dialog?.addEventListener('close', () => returnFocus?.focus());

  function safeArtwork(value) {
    try {
      const url = new URL(String(value || ''));
      return url.protocol === 'https:' && url.hostname === 'image.tmdb.org' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function loadPreviewImage(image, source) {
    if (!image || !source) return;
    image.addEventListener('load', () => {
      image.hidden = false;
      image.classList.add('is-loaded');
      image.parentElement?.classList.add('has-artwork');
    }, {once:true});
    image.addEventListener('error', () => { image.hidden = true; }, {once:true});
    image.src = source;
  }

  // Reuse the site's live catalog for the illustrative phone preview.
  (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL('/api/browse?type=movie&sort=trending&page=1&region=GLOBAL') : '/api/browse?type=movie&sort=trending&page=1&region=GLOBAL', {
        credentials:'same-origin', signal:controller.signal, headers:{Accept:'application/json'}
      });
      if (!response.ok) return;
      const data = await response.json();
      const items = Array.isArray(data.results) ? data.results.filter(item => item && typeof item === 'object') : [];
      const featured = items.find(item => safeArtwork(item.backdrop));
      if (featured) {
        loadPreviewImage(document.querySelector('#app-preview-backdrop'), safeArtwork(featured.backdrop));
        const title = document.querySelector('#app-preview-title');
        const meta = document.querySelector('#app-preview-meta');
        if (title) title.textContent = String(featured.name || featured.title || 'Discover something great').slice(0, 100);
        if (meta) meta.textContent = [featured.year, 'Movie', 'Trending now'].filter(Boolean).join(' · ');
      }
      items.filter(item => safeArtwork(item.poster)).slice(1, 5).forEach((item, index) => {
        const slot = index + 1;
        loadPreviewImage(document.querySelector(`#app-preview-poster-${slot}`), safeArtwork(item.poster));
        const title = document.querySelector(`#app-preview-poster-title-${slot}`);
        if (title) title.textContent = String(item.name || item.title || '').slice(0, 100);
      });
    } catch { /* The designed phone preview has a complete branded fallback. */ }
    finally { clearTimeout(timeout); }
  })();
})();
