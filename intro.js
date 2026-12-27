(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const params = new URLSearchParams(window.location.search);
  const type = params.get('type');
  const id = params.get('id') || '';
  const validTitle = ['movie', 'series'].includes(type) && /^[1-9]\d{0,11}$/.test(id);
  const hasEpisode = type === 'series' && /^\d{1,5}$/.test(params.get('season') || '') && Number(params.get('season')) <= 10000 && /^[1-9]\d{0,5}$/.test(params.get('episode') || '') && Number(params.get('episode')) <= 100000;
  const episodeLabel = hasEpisode ? `Season ${Number(params.get('season'))} · Episode ${Number(params.get('episode'))}` : '';
  function withEpisode(values) {
    const result = new URLSearchParams(values);
    if (hasEpisode) { result.set('season', String(Number(params.get('season')))); result.set('episode', String(Number(params.get('episode')))); }
    return result;
  }
  const browsePaths = new Set(['/', '/index.html', '/dist/index.html', '/platform.html', '/dist/platform.html', '/browse.html', '/dist/browse.html']);
  const watchPaths = new Set(['/watch.html', '/dist/watch.html']);
  const clipIds = new Set(['hbo-max','dreamworks','toei-animation','pixar','lionsgate','20th-century-studios', 'a24', 'amazon-prime', 'columbia-pictures', 'marvel-studios', 'netflix', 'paramount-pictures', 'sony', 'universal-pictures', 'walt-disney', 'warner-bros-pictures']);
  const video = $('#intro-video');
  const stage = $('#intro-stage');
  const duration = 4000;
  const controllers = new Set();
  let company;
  let titleName = '';
  let mode = 'loading';
  let played = 0;
  let lastTick = performance.now();
  let lastMediaTime = 0;
  let inView = true;
  let isPlaying = false;
  let desiredPlayback = true;
  let finished = false;
  let disposed = false;
  let retryingClip = false;
  let hasRetriedClip = false;
  let objectUrl = '';
  let stalledTimer;

  function safeBrowseFrom(value, depth = 0) {
    if (!value || depth > 1) return '/index.html';
    try {
      const url = new URL(value, window.location.origin);
      if (url.origin !== window.location.origin || url.username || url.password) return '/index.html';
      if (watchPaths.has(url.pathname) && url.searchParams.get('type') === type && url.searchParams.get('id') === id) {
        return safeBrowseFrom(url.searchParams.get('from'), depth + 1);
      }
      return browsePaths.has(url.pathname) ? `${url.pathname}${url.search}${url.hash}` : '/index.html';
    } catch { return '/index.html'; }
  }

  const browseFrom = safeBrowseFrom(params.get('from'));
  const backToTitle = validTitle ? `/watch.html?${withEpisode({ type, id, from: browseFrom })}` : browseFrom;
  let destination = backToTitle+'&preview=ended';
  $('#skip-opening').addEventListener('click',finishOpening);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')finishOpening()});
  $('#intro-back').href = backToTitle;

  function cleanText(value, limit = 180) {
    return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, limit) : '';
  }

  function safeLogo(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && url.hostname === 'image.tmdb.org' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function cleanCompany(value) {
    if (!value || typeof value !== 'object') return null;
    const name = cleanText(value.name, 120);
    if (!name) return null;
    const companyId = clipIds.has(value.id) ? value.id : '';
    const clip = companyId && value.clip === `/intros/${companyId}.mp4` ? `/intros/${companyId}.mp4` : '';
    return { id: companyId, name, logo: safeLogo(value.logo), kind: value.kind === 'original_network' ? 'original_network' : 'production_company', clip, matchVersion: value.matchVersion === 2 ? 2 : 0 };
  }

  function cachedTitle() {
    try {
      const raw = sessionStorage.getItem(`cinelya:intro:${type}:${id}`);
      if (!raw || raw.length > 6000) return null;
      const data = JSON.parse(raw);
      if (!data || data.type !== type || String(data.id) !== id || !cleanText(data.name)) return null;
      if (cleanCompany(data.introBrand)?.matchVersion !== 2 || !Number.isFinite(data.savedAt) || data.savedAt > Date.now() || Date.now() - data.savedAt > 10 * 60 * 1000) return null;
      return { name: cleanText(data.name), introBrand: cleanCompany(data.introBrand) };
    } catch { return null; }
  }

  function setStatus(message) { $('#intro-status').textContent = message; }
  function updateOpeningSound() {
    $('#intro-sound').setAttribute('aria-pressed', String(!video.muted));
    $('#intro-sound').setAttribute('aria-label', video.muted ? 'Unmute opening' : 'Mute opening');
    $('#sound-muted').hidden = !video.muted;
    $('#sound-on').hidden = video.muted;
    $('#intro-start-label').textContent = 'Play opening with sound';
  }
  function startOpeningWithSound(restart = false) {
    if (disposed || finished || mode !== 'video') return;
    video.defaultMuted = false;
    video.removeAttribute('muted');
    video.muted = false; video.volume = 1;
    try { localStorage.setItem('cinelya:media-muted-v2', 'false'); } catch { /* Sound does not depend on storage. */ }
    // Unmuting a running opening keeps its four-second transition on schedule.
    if (restart || video.ended) { played = 0; video.currentTime = 0; }
    resetClock(); updateOpeningSound();
    desiredPlayback = true; watchForStall();
    // Keep play() inside the real click event so it has user activation.
    playOpening(false);
  }
  function visible() { return !document.hidden && inView && !disposed; }

  function resetClock() {
    lastTick = performance.now();
    lastMediaTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
  }

  function finishOpening() {
    if (finished || !validTitle || disposed) return;
    finished = true;
    dispose();
    window.location.replace(destination);
  }

  function advanceClock() {
    const now = performance.now();
    const wallDelta = Math.max(0, Math.min(300, now - lastTick));
    const mediaNow = Number.isFinite(video.currentTime) ? video.currentTime : lastMediaTime;
    const mediaDelta = Math.max(0, Math.min(300, (mediaNow - lastMediaTime) * 1000));
    if (visible()) {
      if (mode === 'fallback') played += wallDelta;
      else if (mode === 'video' && isPlaying && !video.paused && !video.seeking && video.readyState >= 2) played += Math.min(wallDelta + 20, mediaDelta);
    }
    lastTick = now;
    lastMediaTime = mediaNow;
    $('#intro-progress').style.transform = `scaleX(${Math.min(1, played / duration)})`;
    if (played >= duration && visible()) finishOpening();
  }

  function clearStallWatchdog() { clearTimeout(stalledTimer); }
  function watchForStall() {
    clearStallWatchdog();
    if (mode !== 'video' || !visible() || !desiredPlayback) return;
    stalledTimer = setTimeout(() => {
      if (mode === 'video' && !disposed && visible() && desiredPlayback && (!isPlaying || video.readyState < 2)) retryClipAsBlob();
    }, 8000);
  }

  function showFallback() {
    if (disposed || finished) return;
    mode = 'fallback';
    isPlaying = false;
    clearStallWatchdog();
    video.pause();
    video.hidden = true;
    video.removeAttribute('src');
    video.load();
    $('#intro-sound').hidden = true;
    $('#intro-play-overlay').hidden = true;
    const name = company?.name || 'Flix4Day';
    $('#company-name').textContent = name;
    $('#company-name').hidden = false;
    const logo = $('#company-logo');
    logo.hidden = true;
    logo.removeAttribute('src');
    if (company?.logo) {
      logo.onload = () => {
        if (mode !== 'fallback') return;
        logo.hidden = false;
        $('#company-name').hidden = true;
      };
      logo.onerror = () => { logo.hidden = true; $('#company-name').hidden = false; };
      logo.src = company.logo;
    }
    $('.fallback-caption').textContent = titleName;
    $('#intro-fallback').hidden = false;
    $('#intro-footer').hidden = false;
    setStatus('');
    played = 0;
    resetClock();
  }

  async function playOpening(allowMutedFallback = true) {
    if (disposed || finished || mode !== 'video' || !visible()) return;
    desiredPlayback = true;
    $('#intro-play-overlay').hidden = true;
    resetClock();
    try {
      await video.play();
      if (disposed || mode !== 'video') return;
      if (!visible()) video.pause();
    } catch (error) {
      if (disposed || mode !== 'video' || retryingClip || !visible()) return;
      if (error?.name === 'NotAllowedError') {
        // A navigation may lose the original Play gesture. Muted playback can
        // still start automatically; the speaker control can restore sound.
        if (allowMutedFallback && !video.muted) {
          video.defaultMuted = true; video.muted = true; video.setAttribute('muted', '');
          updateOpeningSound(); resetClock();
          try {
            await video.play();
            if (disposed || mode !== 'video') return;
            if (!visible()) video.pause();
            return;
          } catch (mutedError) {
            if (disposed || mode !== 'video' || !visible()) return;
            if (mutedError?.name !== 'NotAllowedError') { retryClipAsBlob(); return; }
          }
        }
        desiredPlayback = false;
        clearStallWatchdog();
        $('#intro-play-overlay').hidden = false;
        setStatus('');
      } else {
        retryClipAsBlob();
      }
    }
  }

  async function retryClipAsBlob() {
    if (disposed || mode !== 'video' || retryingClip) return;
    if (hasRetriedClip || !company?.clip) { showFallback(); return; }
    hasRetriedClip = true;
    retryingClip = true;
    clearStallWatchdog();
    video.pause();
    isPlaying = false;
    setStatus('Loading company opening…');
    const controller = new AbortController();
    controllers.add(controller);
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(company.clip, { signal: controller.signal, credentials: 'same-origin', headers: { Accept: 'video/mp4' } });
      if (!response.ok || Number(response.headers.get('content-length')) > 8 * 1024 * 1024) throw new Error('Opening unavailable');
      const blob = await response.blob();
      if (!blob.size || blob.size > 8 * 1024 * 1024) throw new Error('Opening unavailable');
      if (disposed || mode !== 'video') return;
      objectUrl = URL.createObjectURL(new Blob([blob], { type: 'video/mp4' }));
      video.src = objectUrl;
      video.load();
      retryingClip = false;
      setStatus('');
      resetClock();
      watchForStall();
      if (visible() && desiredPlayback) playOpening();
    } catch {
      if (!disposed) showFallback();
    } finally {
      retryingClip = false;
      clearTimeout(timeout);
      controllers.delete(controller);
    }
  }

  function startTitle(data) {
    if (disposed) return;
    titleName = cleanText(data.name) || 'Your selected title';
    company = cleanCompany(data.introBrand);
    if (!company?.clip) {
      const groups=type==='series'?[
        ['netflix','Netflix',[66732]],['hbo-max','HBO Max',[1399,224377]],['toei-animation','Toei Animation',[37854]]
      ]:[
        ['marvel-studios','Marvel Studios',[1003596,1003598,299536,24428,617126,99861,453395,271110,10138,447365,283995,640146,609681,100402]],
        ['warner-bros-pictures','Warner Bros. Pictures',[1170608,693134,438631,141052,1924,1452,414906,27205,671,1117898,1288438]],
        ['20th-century-studios','20th Century Studios',[771,772,127585,246655,320288]],
        ['sony','Sony Pictures',[969681,324857,911916,1260649]],
        ['dreamworks','DreamWorks',[421892]],['pixar','Pixar',[1497464]],['lionsgate','Lionsgate',[1300968]],
        ['paramount-pictures','Paramount Pictures',[1401586]],['universal-pictures','Universal Pictures',[1368337,1297467]]
      ]
      const group=groups.find(g=>g[2].includes(Number(id)))
      company=group?{name:group[1],clip:'/intros/'+group[0]+'.mp4'}:{name:'Flix4Day'}
    }
    const selection=hasEpisode?{season:Number(params.get('season')),number:Number(params.get('episode'))}:null
    window.flixHasMedia({type,id,defaultSeason:1},selection).then(ok=>{
      if(ok)destination='/player.html?'+withEpisode({type,id,action:'play',from:browseFrom,title:titleName})
    })
    document.title = `${company?.name || 'Company intro'} · ${titleName} — Flix4Day`;
    $('#intro-company').textContent = company?.name || 'Flix4Day';
    $('#intro-title').textContent = episodeLabel ? `${titleName} · ${episodeLabel}` : titleName;
    $('#intro-footer').hidden = false;
    if (!company?.clip) { showFallback(); return; }
    mode = 'video';
    video.hidden = false;
    try { video.muted = localStorage.getItem('cinelya:media-muted-v2') === 'true'; }
    catch { video.muted = false; }
    video.volume = 1;
    updateOpeningSound();
    video.loop = false;
    video.src = `${company.clip}?v=folder-1`;
    $('#intro-sound').hidden = false;
    setStatus('');
    resetClock();
    watchForStall(); playOpening();
  }

  async function loadTitle() {
    const cached = cachedTitle();
    const controller = new AbortController();
    controllers.add(controller);
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`/api/title?${new URLSearchParams({ type, id })}`, { signal: controller.signal, credentials: 'same-origin', headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Title unavailable');
      const data = await response.json();
      if (!data || data.type !== type || String(data.id) !== id) throw new Error('Title unavailable');
      try {
        const introBrand = cleanCompany(data.introBrand);
        if (introBrand?.matchVersion === 2) sessionStorage.setItem(`cinelya:intro:${type}:${id}`, JSON.stringify({type, id: Number(id), name: cleanText(data.name), introBrand, savedAt: Date.now()}));
      } catch { /* A storage restriction must not prevent the opening. */ }
      if (!disposed) startTitle(data);
    } catch {
      if (!disposed) startTitle(cached || { name: 'Your selected title', introBrand: null });
    } finally {
      clearTimeout(timeout);
      controllers.delete(controller);
    }
  }

  function onVisibilityChange() {
    resetClock();
    if (mode !== 'video') return;
    if (!visible()) { clearStallWatchdog(); video.pause(); }
    else if (desiredPlayback) { watchForStall(); playOpening(); }
  }

  function dispose() {
    disposed = true;
    clearInterval(clockTimer);
    clearStallWatchdog();
    controllers.forEach(controller => controller.abort());
    controllers.clear();
    video.pause();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    observer?.disconnect();
  }

  video.addEventListener('playing', () => { if (mode !== 'video') return; isPlaying = true; clearStallWatchdog(); setStatus(''); $('#intro-play-overlay').hidden = true; resetClock(); });
  video.addEventListener('pause', () => { advanceClock(); isPlaying = false; resetClock(); });
  video.addEventListener('waiting', () => { advanceClock(); isPlaying = false; watchForStall(); });
  video.addEventListener('stalled', watchForStall);
  video.addEventListener('seeking', () => { advanceClock(); resetClock(); });
  video.addEventListener('seeked', resetClock);
  video.addEventListener('timeupdate', advanceClock);
  video.addEventListener('ended', () => {
    if (mode !== 'video' || disposed || !visible()) return;
    // The supplied excerpts are four seconds long. Finish on their final frame
    // rather than replaying the opening because of the last timer interval.
    finishOpening();
  });
  video.addEventListener('error', () => { if (mode === 'video' && !retryingClip) retryClipAsBlob(); });
  $('#intro-start').addEventListener('click', () => startOpeningWithSound(true));
  $('#intro-sound').addEventListener('click', () => {
    if (video.muted || video.volume === 0) { startOpeningWithSound(); return; }
    video.muted = true;
    try { localStorage.setItem('cinelya:media-muted-v2', 'true'); } catch { /* Playback works without storage. */ }
    updateOpeningSound();
  });
  video.addEventListener('volumechange', updateOpeningSound);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', dispose);
  window.addEventListener('pageshow', event => { if (event.persisted) window.location.reload(); });
  const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    const next = entries.some(entry => entry.isIntersecting && entry.intersectionRatio > 0);
    if (next === inView) return;
    inView = next;
    onVisibilityChange();
  }, { threshold: 0.01 }) : null;
  observer?.observe(stage);
  const clockTimer = setInterval(advanceClock, 100);

  if (!validTitle) {
    $('#intro-back').setAttribute('aria-label', 'Return to browsing');
    setStatus('Choose a movie or series to see its company opening.');
    dispose();
  } else if(cleanText(params.get('title')))startTitle({name:params.get('title')});
  else loadTitle();
})();
