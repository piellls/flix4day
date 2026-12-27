(() => {
  'use strict';

  const phone = window.matchMedia('(max-width: 560px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function captureAttributes(node, names) {
    return names.map(name => [name, node.getAttribute(name)]);
  }

  function restoreAttributes(node, attributes) {
    attributes.forEach(([name, value]) => {
      if (value === null) node.removeAttribute(name);
      else node.setAttribute(name, value);
    });
  }

  function markPosition(node) {
    const parent = node.parentNode;
    const next = node.nextSibling;
    const marker = document.createComment(`phone-carousel: ${node.id || 'control'}`);
    parent.insertBefore(marker, node);
    return () => {
      if (marker.parentNode) marker.replaceWith(node);
      else parent.insertBefore(node, next?.parentNode === parent ? next : null);
    };
  }

  function arrow(direction, label, rowId) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-controls', rowId);
    const icon = document.createElement('i');
    icon.className = `fa-solid fa-chevron-${direction < 0 ? 'left' : 'right'}`;
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon);
    return button;
  }

  function entry({id, kind, label, previousId, nextId, previousLabel, nextLabel}) {
    const row = document.getElementById(id);
    const existingPrevious = previousId && document.getElementById(previousId);
    const existingNext = nextId && document.getElementById(nextId);
    if (!row || (previousId && (!existingPrevious || !existingNext))) return null;
    let unmount = null;

    return {
      mount() {
        if (unmount || !row.parentNode) return;
        const controller = new AbortController();
        const signal = controller.signal;
        const ownedButtons = !existingPrevious;
        const previous = existingPrevious || arrow(-1, previousLabel, id);
        const next = existingNext || arrow(1, nextLabel, id);
        const rowAttributes = captureAttributes(row, ['tabindex', 'aria-label']);
        const buttonAttributes = [previous, next].map(button => captureAttributes(button, ['class']));
        const restoreRow = markPosition(row);
        const restoreButtons = ownedButtons ? [] : [previous, next].map(markPosition);
        const controlParents = ownedButtons ? [] : [...new Set([previous.parentElement, next.parentElement])];
        const parentAttributes = controlParents.map(parent => captureAttributes(parent, ['hidden']));
        const shell = document.createElement('div');
        shell.className = `phone-carousel phone-${kind}-carousel`;
        shell.hidden = row.hidden || (ownedButtons && row.children.length === 0);
        row.parentNode.insertBefore(shell, row);
        previous.classList.add('phone-carousel-button', 'phone-carousel-prev');
        next.classList.add('phone-carousel-button', 'phone-carousel-next');
        shell.append(previous, row, next);
        controlParents.forEach(parent => { parent.hidden = true; });
        if (ownedButtons) {
          if (!row.hasAttribute('tabindex')) row.setAttribute('tabindex', '0');
          if (!row.getAttribute('aria-label')?.trim()) row.setAttribute('aria-label', label);
        }

        let mounted = true;
        let frame = null;
        function update() {
          frame = null;
          if (!mounted) return;
          shell.hidden = row.hidden || (ownedButtons && row.children.length === 0);
          const maximum = Math.max(0, row.scrollWidth - row.clientWidth);
          const position = Math.max(0, Math.min(maximum, row.scrollLeft));
          const unavailable = row.hidden || !row.children.length || row.clientWidth === 0 || maximum <= 2;
          previous.disabled = unavailable || position <= 2;
          next.disabled = unavailable || position >= maximum - 2;
        }
        function scheduleUpdate() {
          if (mounted && frame === null) frame = requestAnimationFrame(update);
        }
        function move(direction) {
          row.scrollBy({
            left: direction * row.clientWidth,
            behavior: reducedMotion.matches ? 'auto' : 'smooth'
          });
          scheduleUpdate();
        }

        if (ownedButtons) {
          previous.addEventListener('click', () => move(-1), {signal});
          next.addEventListener('click', () => move(1), {signal});
          row.addEventListener('keydown', event => {
            if (event.target !== row || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
            event.preventDefault();
            move(event.key === 'ArrowRight' ? 1 : -1);
          }, {signal});
        }
        row.addEventListener('scroll', scheduleUpdate, {passive: true, signal});
        row.addEventListener('scrollend', scheduleUpdate, {signal});
        row.addEventListener('load', scheduleUpdate, {capture: true, signal});
        window.addEventListener('resize', scheduleUpdate, {passive: true, signal});
        const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleUpdate) : null;
        resize?.observe(row);
        resize?.observe(shell);
        const mutation = typeof MutationObserver === 'function' ? new MutationObserver(scheduleUpdate) : null;
        mutation?.observe(row, {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class']});

        unmount = () => {
          mounted = false;
          controller.abort();
          resize?.disconnect();
          mutation?.disconnect();
          if (frame !== null) cancelAnimationFrame(frame);
          restoreRow();
          restoreButtons.forEach(restore => restore());
          controlParents.forEach((parent, index) => restoreAttributes(parent, parentAttributes[index]));
          restoreAttributes(row, rowAttributes);
          [previous, next].forEach((button, index) => restoreAttributes(button, buttonAttributes[index]));
          shell.remove();
          unmount = null;
        };
        update();
        scheduleUpdate();
      },
      unmount() { unmount?.(); }
    };
  }

  function initialize() {
    if (document.body.dataset.page === 'watch') return;
    const carousels = [
      entry({id: 'platform-grid', kind: 'platform', label: 'Streaming platforms', previousLabel: 'Previous platforms', nextLabel: 'Next platforms'}),
      entry({id: 'platform-movie-grid', kind: 'movie', previousId: 'platform-movie-prev', nextId: 'platform-movie-next'}),
      entry({id: 'platform-series-grid', kind: 'movie', previousId: 'platform-series-prev', nextId: 'platform-series-next'}),
      entry({id: 'watch-order-grid', kind: 'movie', previousId: 'watch-order-prev', nextId: 'watch-order-next'}),
      entry({id: 'similar-grid', kind: 'movie', previousId: 'similar-prev', nextId: 'similar-next'})
    ].filter(Boolean);
    function sync() {
      carousels.forEach(carousel => { if (phone.matches) carousel.mount(); else carousel.unmount(); });
    }
    if (typeof phone.addEventListener === 'function') phone.addEventListener('change', sync);
    else phone.addListener(sync);
    sync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, {once: true});
  else initialize();
})();
