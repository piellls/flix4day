(() => {
  'use strict';

  const storageKey = 'olloflix-midnight-black';
  const root = document.documentElement;

  function readMidnightBlack() {
    try {
      return localStorage.getItem(storageKey) === 'on';
    } catch {
      return false;
    }
  }

  // Apply the saved background before the page renders.
  root.toggleAttribute('data-midnight-black', readMidnightBlack());

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('[data-lighting-toggle]');

    function applyMidnightBlack(enabled) {
      root.toggleAttribute('data-midnight-black', enabled);
      toggle?.setAttribute('aria-pressed', String(enabled));
    }

    applyMidnightBlack(root.hasAttribute('data-midnight-black'));

    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener('click', () => {
        const enabled = !root.hasAttribute('data-midnight-black');
        applyMidnightBlack(enabled);
        try {
          if (enabled) localStorage.setItem(storageKey, 'on');
          else localStorage.removeItem(storageKey);
        } catch {
          // The button still works for this page when storage is unavailable.
        }
      });
    }

    window.addEventListener('storage', event => {
      if (event.key === storageKey || event.key === null) {
        applyMidnightBlack(readMidnightBlack());
      }
    });

    window.addEventListener('pageshow', event => {
      if (event.persisted) applyMidnightBlack(readMidnightBlack());
    });
  });
})();
