/* Replace the locker's old Custom JavaScript with this theme.
   Offer links, click tracking, requirements and completion remain provider-owned. */
(() => {
  'use strict';
  window.__cinelyaLockerThemeCleanup?.();
  const events = new AbortController();
  let offerObserver;
  let scrollObserver;
  let scrollFrame = 0;
  let glowFrame = 0;
  window.__cinelyaLockerThemeCleanup = () => {
    events.abort(); offerObserver?.disconnect(); scrollObserver?.disconnect();
    cancelAnimationFrame(scrollFrame); cancelAnimationFrame(glowFrame);
    document.getElementById('cl-scroll-indicator')?.remove();
    document.documentElement.classList.remove('cl-custom-scrollbar');
    if (document.documentElement.id === 'cl-scroll-viewport') document.documentElement.removeAttribute('id');
  };
  // Only same-origin Flix4Day embeds may send commands to the locker.
  const allowedParents = new Set([window.location.origin]);
  const svg = paths => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const icons = {
    gift: svg('<path d="m3 8 4-5h10l4 5-9 13Z" fill="currentColor" fill-opacity=".12"/><path d="M3 8h18M7 3l5 18L17 3M7 3l5 5 5-5"/><path d="m19 15 .6 1.8L21.5 17.5l-1.9.7-.6 1.8-.6-1.8-1.9-.7 1.9-.7Z" fill="currentColor" stroke="none"/>'),
    clipboard: svg('<rect x="4" y="3" width="15" height="18" rx="3" fill="currentColor" fill-opacity=".08"/><path d="M8 7h7M8 11h4M8 15h2"/><circle cx="17" cy="17" r="4.5" fill="#252529"/><path d="m14.8 17 1.5 1.5 2.8-3"/>'),
    phone: svg('<rect x="4" y="3" width="16" height="18" rx="4" fill="currentColor" fill-opacity=".1"/><path d="M9 3.5h6M12 7v8m-3-3 3 3 3-3M9 18h6"/>'),
    bolt: svg('<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z" fill="currentColor" fill-opacity=".12"/>'),
    external: svg('<path d="M14 3h7v7m0-7L10 14"/><path d="M10 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-5"/>'),
    close: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
    lock: svg('<rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor" fill-opacity=".12"/><path class="cl-lock-shackle" d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1" fill="currentColor" stroke="none"/><path d="M12 16v2"/>'),
    film: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4m-4 8h4m10-8h4m-4 8h4"/>'),
  };
  let parentOrigin = '';
  try { const origin = new URL(document.referrer).origin; if (allowedParents.has(origin)) parentOrigin = origin; } catch {}

  function send(type) {
    if (typeof window.cinelyaLockerOnAction === 'function') { window.cinelyaLockerOnAction(type); return; }
    if (window.parent !== window && parentOrigin) window.parent.postMessage({type}, parentOrigin);
  }

  function installScrollDot(root) {
    const viewport = document.scrollingElement || document.documentElement;
    if (!viewport.id) viewport.id = 'cl-scroll-viewport';
    const rail = document.createElement('div');
    rail.id = 'cl-scroll-indicator'; rail.className = 'cl-scroll-indicator'; rail.tabIndex = 0;
    rail.setAttribute('role', 'scrollbar');
    rail.setAttribute('aria-label', 'Scroll offers');
    rail.setAttribute('aria-controls', viewport.id);
    rail.setAttribute('aria-orientation', 'vertical');
    rail.setAttribute('aria-valuemin', '0'); rail.setAttribute('aria-valuemax', '100'); rail.setAttribute('aria-valuenow', '0');
    const dot = document.createElement('span'); dot.className = 'cl-scroll-dot'; dot.setAttribute('aria-hidden', 'true');
    rail.append(dot); document.body.append(rail);
    document.documentElement.classList.add('cl-custom-scrollbar');
    const maxScroll = () => Math.max(0, viewport.scrollHeight - window.innerHeight);
    function update() {
      scrollFrame = 0;
      const maximum = maxScroll();
      rail.hidden = maximum <= 1;
      const ratio = maximum ? Math.max(0, Math.min(1, viewport.scrollTop / maximum)) : 0;
      rail.style.setProperty('--cl-scroll-y', `${ratio * Math.max(0, rail.clientHeight - 6)}px`);
      rail.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    }
    function scheduleUpdate() { if (!scrollFrame) scrollFrame = requestAnimationFrame(update); }
    function moveToPointer(event) {
      const rect = rail.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (event.clientY - rect.top - 3) / Math.max(1, rect.height - 6)));
      window.scrollTo(0, ratio * maxScroll());
      scheduleUpdate();
    }
    let pointer = null;
    rail.addEventListener('pointerdown', event => {
      if (pointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
      event.preventDefault();
      pointer = event.pointerId;
      rail.focus({preventScroll: true}); rail.setPointerCapture(pointer); rail.classList.add('is-dragging');
      moveToPointer(event);
    }, {signal: events.signal});
    rail.addEventListener('pointermove', event => { if (event.pointerId === pointer) moveToPointer(event); }, {signal: events.signal});
    const endDrag = event => {
      if (event.pointerId !== pointer) return;
      if (rail.hasPointerCapture(pointer)) rail.releasePointerCapture(pointer);
      pointer = null; rail.classList.remove('is-dragging');
    };
    rail.addEventListener('pointerup', endDrag, {signal: events.signal});
    rail.addEventListener('pointercancel', endDrag, {signal: events.signal});
    rail.addEventListener('lostpointercapture', () => { pointer = null; rail.classList.remove('is-dragging'); }, {signal: events.signal});
    rail.addEventListener('keydown', event => {
      let next = viewport.scrollTop;
      if (event.key === 'ArrowDown') next += 40;
      else if (event.key === 'ArrowUp') next -= 40;
      else if (event.key === 'PageDown') next += window.innerHeight;
      else if (event.key === 'PageUp') next -= window.innerHeight;
      else if (event.key === ' ') next += window.innerHeight * (event.shiftKey ? -1 : 1);
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = maxScroll();
      else return;
      event.preventDefault(); window.scrollTo(0, Math.max(0, Math.min(maxScroll(), next))); scheduleUpdate();
    }, {signal: events.signal});
    window.addEventListener('scroll', scheduleUpdate, {passive: true, signal: events.signal});
    window.addEventListener('resize', scheduleUpdate, {passive: true, signal: events.signal});
    if (typeof ResizeObserver === 'function') { scrollObserver = new ResizeObserver(scheduleUpdate); scrollObserver.observe(root); }
    update();
  }

  // Present the selected content type, never the redirect domain, in public locker copy.
  const contentType = new URLSearchParams(location.search).get('type');
  const contentName = contentType === 'series' || contentType === 'tv' ? 'series' : 'movie';

  function initialize() {
    const root = document.getElementById('my-locker');
    const top = document.getElementById('my-locker-top');
    const list = document.getElementById('my-locker-body-offers-list');
    if (!root || !top || !list) return;
    root.classList.add('cinelya-locker-redesign');
    list.querySelectorAll('.cl-external').forEach(icon => icon.remove());
    top.innerHTML = `<div class="cl-cover" aria-hidden="true"><img class="cl-cover-image" alt="" hidden><span class="cl-brand"><svg class="site-wordmark-mark" viewBox="0 0 32 32" aria-hidden="true"><use href="./brand-mark.svg#flix4day-mark"/></svg> FLIX4DAY</span><span class="cl-cover-lock">${icons.lock}</span></div>
      <div class="cl-header">
        <div class="cl-poster-wrap"><img class="cl-poster" alt="Selected title poster" hidden><span class="cl-poster-placeholder">${icons.film}</span></div>
        <div><span class="cl-eyebrow">CONTINUE WATCHING</span><strong class="cl-title">Your selected title</strong></div>
        <span class="cl-badge">🍿</span>
      </div>
      <ol class="cl-progress" aria-label="Offer progress">
        <li class="cl-step is-current" aria-current="step"><span class="cl-step-number" aria-hidden="true">1</span><span class="cl-step-label">Choose</span></li>
        <li class="cl-step"><span class="cl-step-number" aria-hidden="true">2</span><span class="cl-step-label">Complete</span></li>
        <li class="cl-step"><span class="cl-step-number" aria-hidden="true">3</span><span class="cl-step-label">Watch</span></li>
      </ol>`;
    const intro = root.querySelector('.my-locker-body-text-top');
    intro.innerHTML = `
      <h1 class="cl-heading">You're almost there 🍿</h1>
      <p class="cl-description"><span translate="no" data-locker-copy="Thanks for watching with us. To keep {Flix4Day} free, please complete"></span> <strong class="cl-description-highlight">one quick offer</strong> <span translate="no" data-locker-copy="below. When it's {confirmed}, we'll take you straight to your movie"></span> <bdi class="cl-description-title cl-description-highlight">this title</bdi>.</p>`;
    const descriptionTitle = intro.querySelector('.cl-description-title');
    const descriptionCopy = intro.querySelectorAll('[data-locker-copy]');
    function renderDescriptionCopy() {
      for (const segment of descriptionCopy) {
        const source = segment.dataset.lockerCopy;
        const translated = window.olloflixLanguage?.translate(source) || source;
        const parts = translated.split(/\{([^{}]+)\}/);
        segment.replaceChildren(...parts.map((part, index) => {
          if (index % 2 === 0) return document.createTextNode(part);
          const emphasis = document.createElement('strong');
          emphasis.className = 'cl-description-emphasis';
          emphasis.textContent = part;
          return emphasis;
        }));
      }
    }
    renderDescriptionCopy();
    document.addEventListener('olloflix:language-change', renderDescriptionCopy, {signal: events.signal});
    document.querySelector('.my-locker-body-text-bottom').innerHTML = '<p class="cl-status" role="status"><span class="cl-spinner" aria-hidden="true"></span><span class="cl-status-text">Choose an offer to get started</span></p><p class="cl-footnote">Keep this tab open — we\'ll detect your completion automatically.</p>';
    document.getElementById('my-locker-bottom').innerHTML = `<span class="cl-terms">Check the offer terms before you start.</span>`;

    function decorateOffers() {
      list.querySelectorAll('a').forEach(link => {
        const rawDetail = link.getAttribute('title') || ''; const nameText = (link.textContent || '').toLowerCase(); const text = nameText + ' ' + rawDetail.toLowerCase(); const friendly = /enter your email|email submit/.test(nameText) ? ['✉️', 'Enter your email', 'Quick signup · about 1 minute'] : /answer a short survey|ipsos|isay|survey/.test(nameText) ? ['💬', 'Answer a short survey', 'Share your opinion · a few minutes'] : /play a mini game|score|goal/.test(nameText) ? ['🎮', 'Play a mini game', 'Score 2 goals to finish'] : /survey|quiz|question|opinion|feedback|cpa|ipsos|isay/.test(text) ? ['💬', 'Answer a short survey', 'Share your opinion · a few minutes'] : /email|sign ?up|register|submit/.test(text) ? ['✉️', 'Enter your email', 'Quick signup · about 1 minute'] : /game|score|goal|play|win/.test(text) ? ['🎮', 'Play a mini game', 'Score 2 goals to finish'] : ['▶️', 'Complete this offer', rawDetail ? rawDetail.slice(0, 90) : 'Check the offer terms before you start']; const detail = friendly[2];
        
        if (!link.querySelector('.cl-external')) { const arrow = document.createElement('span'); arrow.className = 'cl-external'; arrow.innerHTML = icons.external; link.append(arrow); }
        if (link.dataset.cinelyaStyled) {
          const existingIcon = link.querySelector('.cl-offer-icon');
          if (existingIcon) existingIcon.innerHTML = friendly[0];
          const existingDetailIcon = link.querySelector('.cl-offer-detail svg');
          if (existingDetailIcon) existingDetailIcon.remove();
          return;
        }
        link.dataset.cinelyaStyled = 'true';
        const original = link.querySelector('.cl-offer-name') || link.querySelector('span:not(.cl-external)');
        if (!original) return;
        original.querySelectorAll('.difficulty').forEach(el => el.remove());
        original.classList.add('cl-offer-name');
        original.dir = 'auto'; original.textContent = friendly[1]; original.textContent = friendly[1];
        const iconBox = document.createElement('span');
        iconBox.className = 'cl-offer-icon'; iconBox.innerHTML = friendly[0];
        const copy = document.createElement('span'); copy.className = 'cl-offer-copy';
        const description = document.createElement('span'); description.className = 'cl-offer-detail';
        description.innerHTML = '';
        const detailText = document.createElement('span'); detailText.textContent = detail;
        description.append(detailText); copy.append(original, description);
        link.prepend(iconBox, copy);
        link.rel = 'noopener';
      });
    }
    decorateOffers();
    offerObserver = new MutationObserver(decorateOffers);
    offerObserver.observe(list, {childList: true});
    installScrollDot(root);
    let glowOffer = null;
    let glowX = 0, glowY = 0, targetX = 0, targetY = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function paintGlow() {
      glowFrame = 0;
      if (!glowOffer?.isConnected) return;
      glowX += (targetX - glowX) * .16; glowY += (targetY - glowY) * .16;
      glowOffer.style.setProperty('--cl-offer-x', `${glowX}px`);
      glowOffer.style.setProperty('--cl-offer-y', `${glowY}px`);
      if (Math.abs(targetX - glowX) + Math.abs(targetY - glowY) > .3) glowFrame = requestAnimationFrame(paintGlow);
    }
    list.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
      const link = event.target.closest('a'); if (!link || !list.contains(link)) return;
      const rect = link.getBoundingClientRect();
      targetX = event.clientX - rect.left; targetY = event.clientY - rect.top;
      if (glowOffer !== link) { glowOffer = link; glowX = targetX; glowY = targetY; }
      if (!glowFrame) glowFrame = requestAnimationFrame(paintGlow);
    }, {signal: events.signal});
    let offerOpened = false;
    let completionConfirmed = false;
    function renderProgress() {
      const steps = top.querySelectorAll('.cl-step');
      const active = completionConfirmed ? 2 : offerOpened ? 1 : 0;
      const labels = completionConfirmed
        ? ['Choose', 'Complete', 'Watch']
        : offerOpened
          ? ['Choose', 'Complete', 'Watch']
          : ['Choose', 'Complete', 'Watch'];
      steps.forEach((step, index) => {
        const complete = completionConfirmed && index < 2;
        step.classList.toggle('is-current', index === active);
        step.classList.toggle('is-complete', complete);
        if (index === active) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
        step.querySelector('.cl-step-number').textContent = complete ? '✓' : String(index + 1);
        step.querySelector('.cl-step-label').textContent = labels[index];
      });
      root.dataset.offerState = completionConfirmed ? 'confirmed' : offerOpened ? 'pending' : 'unselected';
      root.querySelector('.cl-status-text').textContent = completionConfirmed
        ? 'All done — enjoy your movie 🍿'
        : offerOpened
          ? 'Offer opened. Choose an offer to get started.'
          : 'Choose an offer to get started';
      root.querySelector('.cl-spinner').hidden = completionConfirmed;
    }
    renderProgress();
    list.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || !list.contains(link) || completionConfirmed || link.getAttribute('aria-disabled') === 'true') return;
      list.querySelectorAll('.cl-selected').forEach(el => el.classList.remove('cl-selected'));
      link.classList.add('cl-selected');
      // Opening or returning from an offer never confirms its completion.
      offerOpened = true;
      renderProgress();
    }, {signal: events.signal});

    function setTitle(data) {
      if (!data || typeof data.title !== 'string') return;
      document.documentElement.classList.toggle('cl-background-scene', data.backgroundScene === true);
      const title = data.title.trim().slice(0, 220);
      top.querySelector('.cl-title').textContent = title || 'Your selected title';
      if (title) {
        descriptionTitle.setAttribute('translate', 'no');
        descriptionTitle.textContent = title;
      } else {
        descriptionTitle.removeAttribute('translate');
        descriptionTitle.textContent = 'this title';
      }
      const poster = top.querySelector('.cl-poster');
      try {
        const url = new URL(data.poster);
        if (url.protocol !== 'https:' || url.hostname !== 'image.tmdb.org') throw new Error();
        poster.onload = () => { poster.hidden = false; };
        poster.onerror = () => { poster.hidden = true; };
        poster.src = url.href;
      } catch { poster.hidden = true; poster.removeAttribute('src'); }
      const cover = top.querySelector('.cl-cover-image');
      const coverFrame = top.querySelector('.cl-cover');
      function showCover(value, fallback = '') {
        try {
          const url = new URL(value);
          if (url.protocol !== 'https:' || url.hostname !== 'image.tmdb.org') throw new Error();
          cover.onload = () => { cover.hidden = false; coverFrame.classList.add('is-ready'); };
          cover.onerror = () => { cover.hidden = true; coverFrame.classList.remove('is-ready'); if (fallback && fallback !== value) showCover(fallback); };
          cover.src = url.href;
        } catch { cover.hidden = true; coverFrame.classList.remove('is-ready'); cover.removeAttribute('src'); }
      }
      showCover(data.backdrop || data.poster, data.poster);
    }
    // First-party feed adapter: re-use exact provider theme DOM and animations.
    window.cinelyaLocalLocker = {
      setTitle(data) { setTitle(data); },
      setMessage(message) {
        const status = root.querySelector('.cl-status-text');
        if (status) status.textContent = String(message || '').slice(0,240);
      },
      setVerified() { completionConfirmed = true; renderProgress(); },
      setUnverified() { completionConfirmed = false; renderProgress(); }
    };
    window.addEventListener('message', event => {
      if (event.source !== window.parent || !allowedParents.has(event.origin)) return;
      if (event.data?.type === 'cinelya:locker-title') {
        parentOrigin = event.origin;
        setTitle(event.data);
      } else if (event.data?.type === 'cinelya:offer-status' && event.data.status === 'complete') {
        // Sent only by the host's native provider onComplete callback.
        completionConfirmed = true;
        renderProgress();
      }
    }, {signal: events.signal});
    document.addEventListener('keydown', event => { if (event.key === 'Escape') send('cinelya:locker-close'); }, {signal: events.signal});
    // The provider also forwards settings.params in the iframe query string.
    const titleParams = new URLSearchParams(window.location.search);
    const initialTitle = titleParams.get('tmdb_title');
    if (initialTitle) setTitle({
      title: initialTitle,
      poster: titleParams.get('tmdb_poster'),
      backdrop: titleParams.get('tmdb_backdrop'),
      backgroundScene: false
    });
    send('cinelya:locker-ready');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, {once:true});
  else initialize();
})();
