(() => {
  'use strict';

  const scene = document.getElementById('locker-scene');
  const image = document.getElementById('locker-scene-image');
  const slot = document.getElementById('locker-trailer-slot');
  if (!scene || !image || !slot) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  let videoKey = '';
  let player = null;
  let generation = 0;
  let playbackTimer;
  let disposed = false;
  let apiPromise;

  function safeImage(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && url.hostname === 'image.tmdb.org' ? url.href : '';
    } catch { return ''; }
  }

  function youtubeAPI() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Trailer API unavailable')), 12000);
      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        try { previousReady?.(); } finally { resolve(window.YT); }
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => { clearTimeout(timer); reject(new Error('Trailer API unavailable')); };
      document.head.append(script);
    });
    return apiPromise;
  }

  function stop(state = 'image') {
    generation += 1;
    clearTimeout(playbackTimer);
    scene.classList.remove('is-playing');
    scene.dataset.videoState = state;
    try { player?.destroy(); } catch { /* The iframe may already be gone. */ }
    player = null;
    slot.replaceChildren();
  }

  async function start() {
    stop('image');
    if (disposed || !videoKey || reducedMotion.matches) return;
    const current = generation;
    delete scene.dataset.videoError;
    const key = videoKey;
    scene.dataset.videoState = 'loading';
    try {
      const YT = await youtubeAPI();
      if (disposed || current !== generation || reducedMotion.matches) return;
      const frame = document.createElement('iframe');
      const options = new URLSearchParams({autoplay: '1', mute: '1', controls: '0', playsinline: '1', rel: '0', loop: '1', playlist: key, enablejsapi: '1', origin: window.location.origin, disablekb: '1', iv_load_policy: '3'});
      frame.id = 'locker-trailer';
      frame.title = 'Selected title trailer background';
      frame.src = `https://www.youtube-nocookie.com/embed/${key}?${options}`;
      frame.allow = 'autoplay; encrypted-media';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      slot.append(frame);
      player = new YT.Player(frame, {
        events: {
          onReady: event => {
            if (disposed || current !== generation) return;
            event.target.mute();
            if (document.hidden) event.target.pauseVideo();
            else event.target.playVideo();
          },
          onStateChange: event => {
            if (disposed || current !== generation) return;
            if (event.data === YT.PlayerState.PLAYING) {
              clearTimeout(playbackTimer);
              scene.dataset.videoState = 'playing';
              scene.classList.add('is-playing');
            } else if (event.data === YT.PlayerState.ENDED) {
              event.target.seekTo(0, true);
              if (!document.hidden) event.target.playVideo();
            }
          },
          onAutoplayBlocked: () => {
            if (current !== generation) return;
            scene.dataset.videoError = 'autoplay';
            stop('image');
          },
          onError: event => {
            if (current !== generation) return;
            scene.dataset.videoError = String(event.data);
            stop('image');
          }
        }
      });
      playbackTimer = setTimeout(() => {
        if (current === generation && !scene.classList.contains('is-playing') && !document.hidden) {
          scene.dataset.videoError = 'timeout';
          stop('image');
        }
      }, 18000);
    } catch {
      if (current === generation) {
        scene.dataset.videoError = 'api';
        stop('image');
      }
    }
  }

  function update(data = {}) {
    if (disposed) return;
    const artwork = safeImage(data.backdrop) || safeImage(data.poster);
    image.style.backgroundImage = artwork ? `url(${JSON.stringify(artwork)})` : '';
    const nextKey = /^[A-Za-z0-9_-]{11}$/.test(data.trailer || '') ? data.trailer : '';
    if (nextKey === videoKey) return;
    videoKey = nextKey;
    start();
  }

  function destroy() {
    disposed = true;
    stop();
    listeners.abort();
  }

  reducedMotion.addEventListener('change', start, {signal: listeners.signal});
  document.addEventListener('visibilitychange', () => {
    if (disposed || !player) return;
    try {
      player.mute();
      if (document.hidden) player.pauseVideo();
      else if (!reducedMotion.matches) player.playVideo();
    } catch { /* Keep the still image when playback is unavailable. */ }
  }, {signal: listeners.signal});
  window.addEventListener('pagehide', destroy, {once: true});
  window.cinelyaLockerBackground = {update, destroy};
})();
