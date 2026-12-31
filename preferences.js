(() => {
  'use strict';

  const STORAGE_KEY = 'cinelya-appearance-v1';
  const DEFAULTS = Object.freeze({ primary: 'purple', accent: 'purple', mode: 'dark', fps: 60 });
  const COLORS = Object.freeze({
    purple: { primary: '#c700ff', dark: '#db8cff', light: '#8f16ba' },
    blue: { primary: '#2563eb', dark: '#82aaff', light: '#1d4ed8' },
    red: { primary: '#dc2626', dark: '#ff8089', light: '#b91c1c' },
    yellow: { primary: '#facc15', dark: '#facc15', light: '#856000' },
    orange: { primary: '#f97316', dark: '#ffab5c', light: '#a84207' },
    pink: { primary: '#ec4899', dark: '#ff88c3', light: '#ad1468' },
    green: { primary: '#16a34a', dark: '#5ee08b', light: '#13713a' }
  });
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new Map();
  let preferences = readPreferences();
  let refreshControls = () => {};

  function validate(value) {
    const candidate = value && typeof value === 'object' ? value : {};
    const color = Object.prototype.hasOwnProperty.call(COLORS, candidate.primary) ? candidate.primary
      : Object.prototype.hasOwnProperty.call(COLORS, candidate.accent) ? candidate.accent : DEFAULTS.primary;
    return {
      primary: color,
      accent: color,
      mode: candidate.mode === 'light' ? 'light' : 'dark',
      fps: [30, 60, 120].includes(Number(candidate.fps)) ? Number(candidate.fps) : DEFAULTS.fps
    };
  }

  function readPreferences() {
    try {
      return validate(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
    } catch {
      return { ...DEFAULTS };
    }
  }

  function rgb(hex) {
    return [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
  }

  function readableContrast(hex) {
    const [red, green, blue] = rgb(hex).map(channel => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? '#08080c' : '#ffffff';
  }

  function applyPreferences() {
    const primary = COLORS[preferences.primary].primary;
    const accent = COLORS[preferences.accent][preferences.mode];
    const primaryRgb = rgb(primary).join(' ');
    const accentRgb = rgb(accent).join(' ');
    root.dataset.mode = preferences.mode;
    root.dataset.fps = String(preferences.fps);
    root.style.colorScheme = preferences.mode;
    root.style.setProperty('--primary', primary);
    root.style.setProperty('--primary-rgb', primaryRgb);
    root.style.setProperty('--primary-contrast', readableContrast(primary));
    root.style.setProperty('--primary-readable', COLORS[preferences.primary][preferences.mode]);
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-rgb', accentRgb);
    root.style.setProperty('--accent-dim', `rgb(${accentRgb} / .13)`);
    root.style.setProperty('--accent-on-dark', COLORS[preferences.accent].dark);
    for (const [name, duration] of Object.entries({ fast: 0.15, normal: 0.2, medium: 0.25, slow: 0.4 })) {
      root.style.setProperty(`--steps-${name}`, `steps(${Math.max(1, Math.round(duration * preferences.fps))}, end)`);
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = preferences.mode === 'light' ? '#f5f5fa' : '#03050b';
    refreshControls();
  }

  function savePreference(field, value) {
    const update = field === 'color' ? { primary: value, accent: value } : { [field]: value };
    preferences = validate({ ...preferences, ...update });
    applyPreferences();
    let saved = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      saved = false;
    }
    const status = document.getElementById('appearance-status');
    if (status) status.textContent = saved ? 'Appearance saved.' : 'Appearance applied for this visit.';
    document.dispatchEvent(new CustomEvent('cinelya:preferences-change', { detail: { ...preferences } }));
  }

  function settle(animation, completed) {
    if (animation.settled) return;
    animation.settled = true;
    if (animation.frameId !== null) cancelAnimationFrame(animation.frameId);
    if (animations.get(animation.key) === animation) animations.delete(animation.key);
    animation.resolve(completed);
  }

  function complete(animation) {
    if (animation.settled) return;
    try {
      animation.onFrame(1);
      settle(animation, true);
    } catch {
      settle(animation, false);
    }
  }

  const motion = Object.freeze({
    animate(key, duration, onFrame) {
      motion.cancel(key);
      if (typeof onFrame !== 'function') return Promise.resolve(false);
      const durationMs = Math.max(0, Number(duration) || 0);
      return new Promise(resolve => {
        const animation = {
          key,
          duration: durationMs,
          onFrame,
          resolve,
          startedAt: performance.now(),
          lastAppliedAt: 0,
          frameId: null,
          settled: false
        };
        animations.set(key, animation);
        if (!durationMs || reducedMotion.matches || document.hidden) {
          complete(animation);
          return;
        }
        try {
          onFrame(0);
        } catch {
          settle(animation, false);
          return;
        }
        const tick = timestamp => {
          if (animation.settled) return;
          const elapsed = Math.max(0, timestamp - animation.startedAt);
          if (elapsed >= durationMs || reducedMotion.matches || document.hidden) {
            complete(animation);
            return;
          }
          const interval = 1000 / preferences.fps;
          const tolerance = Math.min(0.75, interval * 0.04);
          if (elapsed - animation.lastAppliedAt >= interval - tolerance) {
            try {
              onFrame(elapsed / durationMs);
              animation.lastAppliedAt = elapsed;
            } catch {
              settle(animation, false);
              return;
            }
          }
          if (!animation.settled) animation.frameId = requestAnimationFrame(tick);
        };
        if (!animation.settled) animation.frameId = requestAnimationFrame(tick);
      });
    },
    cancel(key) {
      const animation = animations.get(key);
      if (animation) settle(animation, false);
    },
    cancelAll() {
      for (const animation of [...animations.values()]) settle(animation, false);
    }
  });

  window.cinelyaMotion = motion;
  window.cinelyaPreferences = Object.freeze({
    get primary() { return preferences.primary; },
    get accent() { return preferences.accent; },
    get mode() { return preferences.mode; },
    get fps() { return preferences.fps; },
    get current() { return { ...preferences }; }
  });
  applyPreferences();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const animation of [...animations.values()]) complete(animation);
  });
  const onReducedMotionChange = event => {
    if (event.matches) for (const animation of [...animations.values()]) complete(animation);
  };
  if (typeof reducedMotion.addEventListener === 'function') reducedMotion.addEventListener('change', onReducedMotionChange);
  else if (typeof reducedMotion.addListener === 'function') reducedMotion.addListener(onReducedMotionChange);
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    preferences = readPreferences();
    applyPreferences();
    document.dispatchEvent(new CustomEvent('cinelya:preferences-change', { detail: { ...preferences } }));
  });

  function setupControls() {
    const toggle = document.getElementById('appearance-toggle');
    const panel = document.getElementById('appearance-panel');
    const closeButton = document.getElementById('appearance-close');
    if (!toggle || !panel) return;
    const colorButtons = [...panel.querySelectorAll('[data-color]')];
    const modeButtons = [...panel.querySelectorAll('[data-mode]')];
    const fpsButtons = [...panel.querySelectorAll('[data-fps]')];

    refreshControls = () => {
      for (const button of colorButtons) {
        const selected = preferences.primary === button.dataset.color;
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('is-selected', selected);
      }
      for (const button of modeButtons) {
        const selected = preferences.mode === button.dataset.mode;
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('is-selected', selected);
      }
      for (const button of fpsButtons) {
        const selected = preferences.fps === Number(button.dataset.fps);
        button.setAttribute('aria-pressed', String(selected));
        button.classList.toggle('is-selected', selected);
      }
    };

    function closePanel(returnFocus = false) {
      if (panel.hidden) return;
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      if (returnFocus) toggle.focus({ preventScroll: true });
    }

    toggle.addEventListener('click', () => {
      if (!panel.hidden) {
        closePanel(true);
        return;
      }
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      document.dispatchEvent(new CustomEvent('cinelya:panel-open', { detail: 'appearance' }));
      (closeButton || panel.querySelector('button'))?.focus({ preventScroll: true });
    });
    closeButton?.addEventListener('click', () => closePanel(true));
    panel.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || !panel.contains(button)) return;
      const color = button.dataset.color;
      if (Object.prototype.hasOwnProperty.call(COLORS, color)) {
        savePreference('color', color);
      } else if (button.dataset.mode === 'dark' || button.dataset.mode === 'light') {
        savePreference('mode', button.dataset.mode);
      } else if ([30, 60, 120].includes(Number(button.dataset.fps))) {
        savePreference('fps', Number(button.dataset.fps));
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) {
        event.preventDefault();
        closePanel(true);
      }
    });
    for (const type of ['click', 'focusin']) {
      document.addEventListener(type, event => {
        if (!panel.hidden && event.target instanceof Node && !panel.contains(event.target) && !toggle.contains(event.target)) closePanel();
      });
    }
    document.addEventListener('cinelya:panel-open', event => {
      if (event.detail !== 'appearance') closePanel();
    });
    refreshControls();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupControls, { once: true });
  else setupControls();
})();

// GA4 for public catalogue pages only.
(() => {
  const id = 'G-29WKZLG8ZH';
  if (!['flix4day.com','www.flix4day.com'].includes(location.hostname) || window.top !== window ||
      !['/','/index.html','/watch.html','/browse.html','/search.html','/about.html','/contact.html','/services.html','/credits.html','/platform.html','/movies.html','/series.html','/download.html'].includes(location.pathname) ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window['ga-disable-' + id] || document.getElementById('flix-ga4')) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); };
  const gtag = window.gtag;
  gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
  gtag('js',new Date());
  gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false});
  const script = document.createElement('script');
  script.id = 'flix-ga4'; script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(script);
})();
