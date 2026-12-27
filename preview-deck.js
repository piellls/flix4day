(() => {
  'use strict';

  const gallery = document.querySelector('.hero-preview.preview-deck');
  if (!gallery) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggles = [...gallery.querySelectorAll('[data-preview-toggle]')];
  const states = new Map();
  let active = null;
  let frontLayer = 6;
  let resizeFrame = 0;

  gallery.querySelectorAll('[data-preview-card]').forEach(card => {
    const key = card.dataset.previewCard;
    if (!key || states.has(key)) return;
    states.set(key, {
      key, card,
      detail:card.querySelector('.preview-card-detail'),
      closeButton:card.querySelector('[data-preview-close]'),
      trigger:card.querySelector('.preview-card-trigger'),
      phase:'idle', origin:null, revealTimer:0, closeTimer:0
    });
  });
  if (!states.size) return;

  function syncAccessibility(state, expanded) {
    toggles.filter(button => button.dataset.previewToggle === state.key).forEach(button => {
      button.setAttribute('aria-expanded', String(expanded));
    });
  }

  function showDetail(state, visible) {
    if (state.detail) {
      state.detail.inert = !visible;
      state.detail.setAttribute('aria-hidden', String(!visible));
    }
    if (state.closeButton) state.closeButton.hidden = !visible;
  }

  function resetTransform(state) {
    ['--preview-x', '--preview-y', '--preview-rotation', '--preview-scale'].forEach(property => {
      state.card.style.removeProperty(property);
    });
  }

  function syncGallery() {
    const busy = [...states.values()].some(state => state.phase !== 'idle');
    gallery.classList.toggle('has-active-preview', busy);
    if (!busy) delete gallery.dataset.activePreview;
  }

  function finishClose(state) {
    clearTimeout(state.revealTimer);
    clearTimeout(state.closeTimer);
    state.revealTimer = 0;
    state.closeTimer = 0;
    state.phase = 'idle';
    state.card.classList.remove('is-peeking', 'is-front', 'is-open', 'is-closing');
    state.card.style.removeProperty('--preview-layer');
    resetTransform(state);
    syncGallery();
  }

  function close(state, {immediate = false, restoreFocus = false} = {}) {
    if (!state || state.phase === 'idle') return;
    clearTimeout(state.revealTimer);
    clearTimeout(state.closeTimer);
    state.revealTimer = 0;
    state.closeTimer = 0;
    if (active === state) active = null;
    syncAccessibility(state, false);
    showDetail(state, false);
    state.phase = 'closing';
    state.card.classList.remove('is-peeking', 'is-open');
    state.card.classList.add('is-closing');
    resetTransform(state);
    if (restoreFocus) {
      const target = state.origin?.isConnected ? state.origin : state.trigger;
      target?.focus({preventScroll:true});
    }
    if (immediate || reducedMotion.matches) finishClose(state);
    else state.closeTimer = setTimeout(() => finishClose(state), 520);
  }

  function restingRotation(state) {
    const value = parseFloat(getComputedStyle(state.card).getPropertyValue('--card-rest-rotation'));
    return Number.isFinite(value) ? value : (state.key === 'saved' ? -13 : 14);
  }

  function positionInFront(state) {
    const width = state.card.offsetWidth;
    const height = state.card.offsetHeight;
    if (!width || !height) return false;
    const availableWidth = Math.max(1, gallery.clientWidth - 28);
    const desiredWidth = Math.min(285, Math.max(240, gallery.clientWidth * .56), availableWidth);
    const scale = Math.min(desiredWidth / width, Math.max(1, gallery.clientHeight - 64) / height);
    const x = gallery.clientWidth / 2 - (state.card.offsetLeft + width / 2);
    const y = gallery.clientHeight / 2 - 10 - (state.card.offsetTop + height / 2);
    state.card.style.setProperty('--preview-x', `${x}px`);
    state.card.style.setProperty('--preview-y', `${y}px`);
    state.card.style.setProperty('--preview-rotation', '0deg');
    state.card.style.setProperty('--preview-scale', String(scale));
    return true;
  }

  function lift(state) {
    state.revealTimer = 0;
    if (active !== state || !state.card.isConnected) return;
    state.phase = 'open';
    state.card.classList.remove('is-peeking', 'is-closing');
    state.card.style.setProperty('--preview-layer', String(++frontLayer));
    state.card.classList.add('is-front', 'is-open');
    if (!positionInFront(state)) {
      close(state, {immediate:true});
      return;
    }
    showDetail(state, true);
  }

  function open(state, origin) {
    if (!state || !state.card.isConnected) return;
    if (active === state) {
      close(state, {restoreFocus:false});
      return;
    }
    if (active) close(active);
    clearTimeout(state.revealTimer);
    clearTimeout(state.closeTimer);
    state.closeTimer = 0;
    state.origin = origin;
    active = state;
    syncAccessibility(state, true);
    gallery.dataset.activePreview = state.key;
    gallery.classList.add('has-active-preview');
    state.card.classList.remove('is-closing');

    // A closing card reverses from its current visual position, without jumping.
    if (state.card.classList.contains('is-front') || reducedMotion.matches) {
      lift(state);
      return;
    }
    state.phase = 'peeking';
    state.card.classList.add('is-peeking');
    const direction = state.key === 'saved' ? -1 : 1;
    state.card.style.setProperty('--preview-x', `${direction * Math.min(18, gallery.clientWidth * .035)}px`);
    state.card.style.setProperty('--preview-y', '-6px');
    state.card.style.setProperty('--preview-rotation', `${restingRotation(state) + direction * 3}deg`);
    state.card.style.setProperty('--preview-scale', '1.02');
    state.revealTimer = setTimeout(() => lift(state), 120);
  }

  gallery.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const closeButton = event.target.closest('[data-preview-close]');
    if (closeButton && gallery.contains(closeButton)) {
      const state = states.get(closeButton.closest('[data-preview-card]')?.dataset.previewCard);
      close(state, {restoreFocus:true});
      return;
    }
    const toggle = event.target.closest('[data-preview-toggle]');
    if (toggle && gallery.contains(toggle)) open(states.get(toggle.dataset.previewToggle), toggle);
  });

  document.addEventListener('pointerdown', event => {
    if (!active || !(event.target instanceof Element)) return;
    if (active.card.contains(event.target)) return;
    const toggle = event.target.closest('[data-preview-toggle]');
    if (toggle && gallery.contains(toggle)) return;
    close(active);
  }, {passive:true});

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !active) return;
    event.preventDefault();
    close(active, {restoreFocus:true});
  });

  function closeAllImmediately() {
    states.forEach(state => close(state, {immediate:true}));
  }
  window.addEventListener('blur', closeAllImmediately);
  window.addEventListener('pagehide', closeAllImmediately);
  document.addEventListener('visibilitychange', () => { if (document.hidden) closeAllImmediately(); });
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      if (active?.phase === 'open') positionInFront(active);
    });
  }, {passive:true});
  reducedMotion.addEventListener('change', () => {
    states.forEach(state => {
      if (state === active) {
        clearTimeout(state.revealTimer);
        lift(state);
      } else if (state.phase === 'closing') finishClose(state);
    });
  });
})();
