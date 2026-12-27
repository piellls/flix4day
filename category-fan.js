(() => {
  'use strict';

  const CARD_COUNT = 4;
  const CLOSE_MS = 440;
  const HOLD_MS = 180;
  const ROTATIONS = [-14, 12, -9, 16];
  const TILTS = [-5, 5, -3, 4];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
  const cleanText = (value, limit = 140) => String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, limit);

  function artworkURL(value) {
    try {
      const url = new URL(String(value || ''));
      return url.protocol === 'https:' && url.hostname === 'image.tmdb.org' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function viewportBounds() {
    const viewport = window.visualViewport;
    const x = viewport?.offsetLeft || 0;
    const y = viewport?.offsetTop || 0;
    const width = viewport?.width || document.documentElement.clientWidth;
    const height = viewport?.height || document.documentElement.clientHeight;
    const bounds = {left:x + 12, right:x + width - 12, top:y + 12, bottom:y + height - 12};
    const header = document.querySelector('.site-header');
    if (header && ['fixed', 'sticky'].includes(getComputedStyle(header).position)) {
      const rect = header.getBoundingClientRect();
      if (rect.width && rect.height && rect.bottom > bounds.top && rect.top < y + Math.min(180, height * .3)) {
        bounds.top = Math.max(bounds.top, rect.bottom + 12);
      }
    }
    document.querySelectorAll('.cinema-bottom-nav').forEach(nav => {
      if (getComputedStyle(nav).position !== 'fixed') return;
      const rect = nav.getBoundingClientRect();
      if (rect.width && rect.height && rect.top < bounds.bottom && rect.top > y + height * .5) bounds.bottom = Math.min(bounds.bottom, rect.top - 12);
    });
    return bounds;
  }

  function arrangeFan(rect, bounds) {
    const sourceX = rect.left + rect.width / 2;
    const sourceY = rect.top + rect.height / 2;
    const gap = 10;
    let arrangement = null;
    for (const ratio of [.6, .55]) {
      const width = rect.width * ratio;
      const height = rect.height * ratio;
      const boxes = ROTATIONS.map(rotation => {
        const radians = Math.abs(rotation) * Math.PI / 180;
        return {
          halfWidth:(width * Math.cos(radians) + height * Math.sin(radians)) / 2 + 6,
          halfHeight:(height * Math.cos(radians) + width * Math.sin(radians)) / 2 + 6
        };
      });
      const halfWidth = Math.max(...boxes.map(box => box.halfWidth));
      const halfHeight = Math.max(...boxes.map(box => box.halfHeight));
      // Reserve the spring's overshoot as well as the final resting position.
      const peak = 1.07;
      const safe = {
        left:Math.max(bounds.left, sourceX + (bounds.left + halfWidth - sourceX) / peak - halfWidth),
        right:Math.min(bounds.right, sourceX + (bounds.right - halfWidth - sourceX) / peak + halfWidth),
        top:Math.max(bounds.top, sourceY + (bounds.top + halfHeight - sourceY) / peak - halfHeight),
        bottom:Math.min(bounds.bottom, sourceY + (bounds.bottom - halfHeight - sourceY) / peak + halfHeight)
      };
      const availableWidth = safe.right - safe.left;
      const availableHeight = safe.bottom - safe.top;
      let points;
      if (availableWidth >= halfWidth * 4 + gap && availableHeight >= halfHeight * 4 + gap) {
        const reachX = clamp(rect.width * .58, halfWidth + gap / 2, availableWidth / 2 - halfWidth);
        const reachY = clamp(rect.height * .64, halfHeight + gap / 2, availableHeight / 2 - halfHeight);
        points = [{x:-reachX,y:-reachY},{x:reachX,y:-reachY},{x:-reachX,y:reachY},{x:reachX,y:reachY}];
      } else if (availableWidth >= halfWidth * 8 + gap * 3 && availableHeight >= halfHeight * 2) {
        // A shallow landscape viewport needs a wider, low fan rather than clipped corners.
        const step = halfWidth * 2 + gap;
        const rise = Math.min(rect.height * .15, (availableHeight - halfHeight * 2) / 2);
        points = [{x:-1.5*step,y:-rise},{x:-.5*step,y:rise},{x:.5*step,y:-rise},{x:1.5*step,y:rise}];
      } else if (availableHeight >= halfHeight * 8 + gap * 3 && availableWidth >= halfWidth * 2) {
        const step = halfHeight * 2 + gap;
        const side = Math.min(rect.width * .15, (availableWidth - halfWidth * 2) / 2);
        points = [{x:-side,y:-1.5*step},{x:side,y:-.5*step},{x:-side,y:.5*step},{x:side,y:1.5*step}];
      } else continue;
      const minX = Math.min(...points.map((point, index) => point.x - boxes[index].halfWidth));
      const maxX = Math.max(...points.map((point, index) => point.x + boxes[index].halfWidth));
      const minY = Math.min(...points.map((point, index) => point.y - boxes[index].halfHeight));
      const maxY = Math.max(...points.map((point, index) => point.y + boxes[index].halfHeight));
      const centerX = clamp(sourceX, safe.left - minX, safe.right - maxX);
      const centerY = clamp(sourceY, safe.top - minY, safe.bottom - maxY);
      arrangement = {
        width, height,
        points:points.map(point => ({x:point.x + centerX - sourceX, y:point.y + centerY - sourceY}))
      };
      break;
    }
    // An unusually tiny visible viewport keeps the original card fully usable.
    return arrangement;
  }

  function mount({gallery, rail}) {
    if (!(gallery instanceof Element) || !(rail instanceof Element)) return null;
    const events = new AbortController();
    const states = new Map();
    const layer = document.createElement('div');
    layer.className = 'cinema-fan-layer';
    layer.setAttribute('aria-hidden', 'true');
    gallery.append(layer);
    let activeState = null;
    let disposed = false;

    function releasePointer(state) {
      const pointerId = state.pointerId;
      state.pointerId = null;
      if (pointerId === null) return;
      try { if (state.card.hasPointerCapture(pointerId)) state.card.releasePointerCapture(pointerId); } catch { /* The browser may already have cancelled capture for scrolling. */ }
    }

    function cleanup(state) {
      clearTimeout(state.cleanupTimer);
      cancelAnimationFrame(state.openFrame);
      state.cleanupTimer = 0;
      state.openFrame = 0;
      state.deck?.remove();
      state.deck = null;
      state.frames = [];
      state.phase = 'idle';
      state.mode = null;
      state.card.classList.remove('is-fan-source');
      if (activeState === state) activeState = null;
    }

    function closeState(state, immediate = false) {
      releasePointer(state);
      state.mode = null;
      if (activeState === state) activeState = null;
      cancelAnimationFrame(state.openFrame);
      state.openFrame = 0;
      if (!state.deck) return;
      if (immediate || reducedMotion.matches) { cleanup(state); return; }
      state.deck.classList.remove('is-open');
      state.deck.classList.add('is-closing');
      state.phase = 'closing';
      clearTimeout(state.cleanupTimer);
      state.cleanupTimer = setTimeout(() => cleanup(state), CLOSE_MS);
    }

    function close(immediate = false) {
      states.forEach(state => closeState(state, immediate));
    }

    function sourceArtwork(state) {
      const image = state.card.querySelector('img');
      return artworkURL(image?.currentSrc || image?.getAttribute('src'));
    }

    function renderItems(state) {
      const fallback = sourceArtwork(state);
      state.frames.forEach((frame, index) => {
        const item = state.items[index];
        const url = item?.artwork || fallback;
        const generation = ++frame.generation;
        frame.title.textContent = item?.name || cleanText(state.card.dataset.genre);
        frame.image.alt = '';
        frame.image.hidden = !url;
        frame.image.onerror = () => {
          if (frame.generation !== generation) return;
          if (fallback && fallback !== url) {
            frame.image.onerror = () => { if (frame.generation === generation) frame.image.hidden = true; };
            frame.image.src = fallback;
          } else frame.image.hidden = true;
        };
        if (url) frame.image.src = url;
        else frame.image.removeAttribute('src');
      });
    }

    function createDeck(state) {
      const deck = document.createElement('div');
      deck.className = 'cinema-fan-deck';
      deck.setAttribute('aria-hidden', 'true');
      deck.style.setProperty('--genre-glow', state.card.style.getPropertyValue('--genre-glow') || '#727986');
      state.frames = Array.from({length:CARD_COUNT}, (_, index) => {
        const satellite = document.createElement('div');
        satellite.className = 'cinema-fan-card';
        satellite.style.setProperty('--fan-i', String(index));
        satellite.style.setProperty('--fan-rotation', `${ROTATIONS[index]}deg`);
        satellite.style.setProperty('--fan-tilt', `${TILTS[index]}deg`);
        satellite.style.setProperty('--fan-float-delay', `${520 + index * 60}ms`);
        satellite.style.setProperty('--fan-float-duration', `${2.8 + index * .32}s`);
        const floating = document.createElement('div');
        floating.className = 'cinema-fan-float';
        const image = document.createElement('img');
        image.decoding = 'async';
        image.draggable = false;
        image.alt = '';
        const title = document.createElement('span');
        title.className = 'cinema-fan-title';
        floating.append(image, title);
        satellite.append(floating);
        deck.append(satellite);
        return {satellite, image, title, generation:0};
      });
      state.deck = deck;
      layer.append(deck);
      renderItems(state);
      return deck;
    }

    function placeDeck(state) {
      const rect = state.card.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      const arrangement = arrangeFan(rect, viewportBounds());
      if (!arrangement) return false;
      const galleryRect = gallery.getBoundingClientRect();
      state.deck.style.left = `${rect.left + rect.width / 2 - galleryRect.left}px`;
      state.deck.style.top = `${rect.top + rect.height / 2 - galleryRect.top}px`;
      state.deck.style.setProperty('--fan-width', `${arrangement.width}px`);
      state.deck.style.setProperty('--fan-height', `${arrangement.height}px`);
      state.frames.forEach((frame, index) => {
        frame.satellite.style.setProperty('--fan-x', `${arrangement.points[index].x}px`);
        frame.satellite.style.setProperty('--fan-y', `${arrangement.points[index].y}px`);
      });
      return true;
    }

    function open(state, mode) {
      if (disposed || !state.card.isConnected) return;
      if (activeState && activeState !== state) closeState(activeState);
      clearTimeout(state.cleanupTimer);
      state.cleanupTimer = 0;
      const fresh = !state.deck;
      if (fresh) createDeck(state);
      if (!placeDeck(state)) { cleanup(state); return; }
      state.mode = mode;
      state.phase = 'opening';
      activeState = state;
      state.card.classList.add('is-fan-source');
      cancelAnimationFrame(state.openFrame);
      if (fresh && !reducedMotion.matches) state.deck.getBoundingClientRect();
      const reveal = () => {
        state.openFrame = 0;
        if (activeState !== state || state.phase !== 'opening') return;
        state.deck.classList.remove('is-closing');
        state.deck.classList.add('is-open');
        state.phase = 'open';
      };
      if (reducedMotion.matches) reveal();
      else state.openFrame = requestAnimationFrame(() => {
        state.openFrame = requestAnimationFrame(reveal);
      });
    }

    function finishPointer(event, cancelled = false) {
      const state = activeState;
      if (!state || state.pointerId !== event.pointerId) return;
      if (cancelled || state.moved || performance.now() - state.downAt >= HOLD_MS) state.suppressUntil = performance.now() + 800;
      closeState(state);
    }

    function register(card) {
      if (disposed || !(card instanceof Element) || states.has(card)) return;
      const state = {
        card, items:[], frames:[], deck:null, phase:'idle', mode:null,
        pointerId:null, downAt:0, downX:0, downY:0, moved:false,
        suppressUntil:0, cleanupTimer:0, openFrame:0
      };
      states.set(card, state);
      card.addEventListener('pointerenter', event => {
        if (event.pointerType === 'mouse' && state.pointerId === null) open(state, 'mouse');
      }, {signal:events.signal});
      card.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse' && state.mode === 'mouse') closeState(state);
      }, {signal:events.signal});
      card.addEventListener('pointerdown', event => {
        if (!['touch', 'pen'].includes(event.pointerType) || event.isPrimary === false || event.button !== 0) return;
        if (activeState && activeState.pointerId !== null && activeState.pointerId !== event.pointerId) return;
        state.downAt = performance.now();
        state.downX = event.clientX;
        state.downY = event.clientY;
        state.moved = false;
        state.pointerId = event.pointerId;
        open(state, event.pointerType);
        if (activeState === state) {
          try { card.setPointerCapture(event.pointerId); } catch { /* Window-level pointerup remains the fallback. */ }
        } else state.pointerId = null;
      }, {passive:true, signal:events.signal});
      card.addEventListener('lostpointercapture', event => {
        if (state.pointerId === event.pointerId) finishPointer(event, true);
      }, {signal:events.signal});
      card.addEventListener('contextmenu', event => {
        if (state.pointerId !== null) event.preventDefault();
      }, {signal:events.signal});
      card.addEventListener('click', event => {
        if (performance.now() >= state.suppressUntil) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      }, {capture:true, signal:events.signal});
      // Keyboard selection is left intact. Focus alone never leaves a fan open.
      card.addEventListener('blur', () => {
        if (state.mode && state.mode !== 'mouse' && state.pointerId === null) closeState(state);
      }, {signal:events.signal});
    }

    function setItems(card, titles) {
      if (!states.has(card)) register(card);
      const state = states.get(card);
      if (!state) return;
      const seen = new Set();
      const items = [];
      (Array.isArray(titles) ? titles : []).forEach(item => {
        if (!item || typeof item !== 'object') return;
        const name = cleanText(item.name || item.title);
        const artwork = artworkURL(item.backdrop) || artworkURL(item.poster);
        const identity = item.id ? `${item.type || ''}:${item.id}` : `${name}:${artwork}`;
        if ((!name && !artwork) || seen.has(identity)) return;
        seen.add(identity);
        items.push({name, artwork});
      });
      // The category's main artwork is usually the first result; reveal other titles.
      state.items = (items.length >= 5 ? items.slice(1, 5) : items.slice(0, CARD_COUNT));
      if (state.items.length) {
        while (state.items.length < CARD_COUNT) state.items.push(state.items[state.items.length % items.length]);
      }
      if (state.deck) renderItems(state);
    }

    window.addEventListener('pointerup', event => finishPointer(event), {capture:true, signal:events.signal});
    window.addEventListener('pointercancel', event => finishPointer(event, true), {capture:true, signal:events.signal});
    window.addEventListener('pointermove', event => {
      const state = activeState;
      if (!state || state.pointerId !== event.pointerId) return;
      if (Math.hypot(event.clientX - state.downX, event.clientY - state.downY) > 12) {
        state.moved = true;
        state.suppressUntil = performance.now() + 800;
        closeState(state);
      }
    }, {passive:true, capture:true, signal:events.signal});
    window.addEventListener('blur', () => close(true), {signal:events.signal});
    window.addEventListener('resize', () => close(true), {passive:true, signal:events.signal});
    window.addEventListener('scroll', () => close(true), {passive:true, capture:true, signal:events.signal});
    window.addEventListener('pagehide', () => close(true), {signal:events.signal});
    document.addEventListener('visibilitychange', () => { if (document.hidden) close(true); }, {signal:events.signal});
    document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); }, {signal:events.signal});
    reducedMotion.addEventListener('change', () => close(true), {signal:events.signal});
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => close(true), {passive:true, signal:events.signal});
      window.visualViewport.addEventListener('scroll', () => close(true), {passive:true, signal:events.signal});
    }

    return Object.freeze({
      register,
      setItems,
      close,
      destroy() {
        if (disposed) return;
        close(true);
        disposed = true;
        events.abort();
        states.clear();
        layer.remove();
      }
    });
  }

  window.olloflixCategoryFan = Object.freeze({mount});
})();
