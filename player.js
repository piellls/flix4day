(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const video = $('#media');
  const frame = $('#player-frame');
  const params = new URLSearchParams(location.search);
  const demoMode = params.get('demo') === '1';
  const watchParent = (() => {
    if (params.get('embed') !== 'watch' || window.parent === window) return null;
    try {
      return window.parent.location.origin === location.origin && window.parent.location.pathname === '/watch.html'
        ? window.parent : null;
    } catch { return null; }
  })();
  document.body.classList.toggle('is-embedded', Boolean(watchParent));
  let embeddedReady = false;
  let closeEmbeddedPlayer = null;
  let controlsLocked = false;
  const titleType = params.get('type');
  const titleId = params.get('id') || '';
  const validTitle = ['movie','series'].includes(titleType) && /^[1-9]\d{0,11}$/.test(titleId);
  // Generic series Play links consistently open S1 E1 across sources, runtime and locker.
  if (validTitle && titleType === 'series') {
    if (!params.has('season')) params.set('season','1');
    if (!params.has('episode')) params.set('episode','1');
    const selectedURL = new URL(location.href);
    selectedURL.searchParams.set('season',params.get('season'));
    selectedURL.searchParams.set('episode',params.get('episode'));
    history.replaceState(null,'',`${selectedURL.pathname}${selectedURL.search}${selectedURL.hash}`);
  }
  const validEpisode = titleType === 'series' && /^\d{1,5}$/.test(params.get('season') || '') && Number(params.get('season')) <= 10000 && /^[1-9]\d{0,5}$/.test(params.get('episode') || '');
  let lockerDelaySeconds = 10;
  const panelSettingsReady = validTitle ? loadPanelSettings() : Promise.resolve(null);
  let lockerUnlocked = !validTitle;
  let lockerNonce = '';
  let verifyingLocker = false;
  const proofController = new AbortController();
  // Standalone access returns a short-lived signed receipt. The server must verify it.
  const grantProof = params.get('proof') || '';
  const grantNonce = params.get('nonce') || '';
  if (validTitle && /^[A-Za-z0-9_-]{16,128}$/.test(grantNonce) && grantProof.length < 8192) {
    const cleanURL = new URL(location.href);
    cleanURL.searchParams.delete('proof'); cleanURL.searchParams.delete('nonce');
    history.replaceState(null, '', cleanURL.pathname + cleanURL.search + cleanURL.hash);
    fetch('./verify-locker.php', {method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({type:titleType,id:titleId,nonce:grantNonce,proof:grantProof,
        ...(validEpisode ? {season:Number(params.get('season')),episode:Number(params.get('episode'))} : {})})})
      .then(response => response.ok ? response.json() : {verified:false})
      .then(data => { if (data.verified === true && data.nonce === grantNonce && !disposed) openVerifiedTitle(); })
      .catch(() => {});
  }
  let lockerPreviewElapsed = 0;
  let lockerPreviewStarted = null;
  let lockerPreviewTimer = 0;
  let lockerDialog = null;
  let lockerFrame = null;
  const STUDIO_CLIPS = new Set([
    '20th-century-studios', 'a24', 'amazon-prime', 'columbia-pictures', 'marvel-studios',
    'netflix', 'paramount-pictures', 'sony', 'universal-pictures', 'walt-disney',
    'warner-bros-pictures', 'tubi', 'pixar', 'supergirl-2026', 'toei-animation',
    'apple-tv', 'crunchyroll', 'hulu', 'lionsgate', 'dreamworks', 'hbo-max',
    'avengers-doomsday',
  ]);
  let studioOpening = chooseStudioOpening(null);
  let studioOpeningQueued = false;
  const catalogueController = new AbortController();
  const runtimeController = new AbortController();
  let episodeController;
  const MAX_PLAYLIST = 4 * 1024 * 1024;
  const SEEK_STEPS = 10000;
  let hls = null;
  let queue = [];
  let queueIndex = -1;
  let ownedQueueURLs = new Set();
  const captionURLs = new Set();
  const externalTrackLabels = new Set();
  let opening = null;
  let openingId = 0;
  let mediaId = 0;
  let idleTimer = 0;
  let loadingTimer = 0;
  let feedbackTimer = 0;
  let autoAttempted = false;
  let wantAutoplay = false;
  let mediaResetting = false;
  let draggingSeek = false;
  let catalogueTitle = '';
  let cataloguePoster = '';
  let catalogueBackdrop = '';
  let catalogueYear = '';
  let catalogueRuntime = 0;
  let catalogueRuntimeSettled = !validTitle;
  let catalogueRuntimeState = validTitle ? 'loading' : 'unavailable';
  let catalogueRuntimeEstimate = null;
  let catalogueRuntimeOverride = false;
  let catalogueReleaseState = 'unknown';
  let movieRuntimeFallback = 0;
  let previewClock = false;
  let previewElapsed = 0;
  let previewStartedAt = null;
  let previewRate = 1;
  let previewTimer = 0;
  let previewFinished = false;
  let sourceSubtitles = [];
  let disposed = false;
  let lastSource = null;
  let preferences = {volume:1,muted:false,speed:1,autoplayNext:true};
  try {
    const saved = JSON.parse(localStorage.getItem('cinelya-player-v1') || 'null');
    if (saved && typeof saved === 'object') {
      if (Number.isFinite(saved.volume)) preferences.volume = Math.max(0,Math.min(1,saved.volume));
      preferences.muted = Boolean(saved.muted);
      if ([0.5,0.75,1,1.25,1.5,2].includes(saved.speed)) preferences.speed = saved.speed;
      if (typeof saved.autoplayNext === 'boolean') preferences.autoplayNext = saved.autoplayNext;
    }
  } catch { /* Playback remains available without browser storage. */ }

  function node(tag,className = '',text = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = String(text);
    return element;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg','use');
    use.setAttribute('href',`#i-${name}`); svg.append(use); svg.setAttribute('aria-hidden','true');
    return svg;
  }
  function setIcon(button,name) { button.replaceChildren(icon(name)); }
  function text(value,limit = 180) { return String(value || '').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,limit); }
  const runtimeEstimateBases = {
    'previous-seasons':'Previous seasons average',
    'season-average':'Selected season average',
    'series-average':'Series episode average',
    'recent-episode':'Most recent released episode',
    'company-average':'Production company average',
  };
  function normalizeRuntimeEstimate(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const basis = Object.hasOwn(runtimeEstimateBases,value.basis) ? value.basis : '';
    const count = Number(value.sampleCount);
    const seasons = Array.isArray(value.seasons) ? [...new Set(value.seasons.map(Number).filter(number => Number.isInteger(number) && number >= 0 && number <= 10000))].slice(0,3) : [];
    const companies = Array.isArray(value.companies) ? value.companies.slice(0,4).map(company => text(company?.name,80)).filter(Boolean) : [];
    return {basis,label:text(value.label,240),sampleCount:Number.isFinite(count) ? Math.max(0,Math.min(1000000,Math.floor(count))) : 0,seasons,companies};
  }
  function runtimeEstimateDescription() {
    const estimate = catalogueRuntimeEstimate;
    if (!estimate) return 'TMDB historical runtime data; sample count unavailable';
    return [
      runtimeEstimateBases[estimate.basis] || 'TMDB historical runtime data',
      estimate.label,
      estimate.sampleCount > 0 ? `${estimate.sampleCount} ${estimate.sampleCount === 1 ? 'sample' : 'samples'}` : 'Sample count unavailable',
      estimate.seasons.length ? `${estimate.seasons.length === 1 ? 'Season' : 'Seasons'} ${estimate.seasons.join(', ')}` : '',
      estimate.companies.join(', '),
    ].filter(Boolean).join(' · ');
  }
  function sourceURL(value,base = location.href) {
    try {
      if (!String(value || '').trim()) return '';
      const url = new URL(String(value).trim(),base);
      return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }
  function imageURL(value) {
    if (typeof value !== 'string' || !value) return '';
    try {
      const url = new URL(value,location.origin);
      if (url.username || url.password) return '';
      const localImage = url.origin === location.origin &&
        /^\/(?:manual-posters\/[a-z0-9_-]+\.(?:jpg|png|webp)|media\/catalog\/\d+-(?:poster|backdrop)\.jpg)$/i.test(url.pathname);
      return url.protocol === 'https:' || localImage ? url.href : '';
    } catch { return ''; }
  }
  function chooseStudioOpening(brand) {
    const matched = STUDIO_CLIPS.has(brand?.id) && brand.clip === `/intros/${brand.id}.mp4`;
    const id = matched ? brand.id : 'universal-pictures';
    const fallback = !matched || Boolean(brand.fallback);
    const name = matched ? text(brand.name,120) || 'Studio' : 'Universal Pictures';
    const protectedOpening = id === 'avengers-doomsday';
    return {
      url:sourceURL(protectedOpening ? './opening-stream.php' : `/intros/${id}.mp4?v=folder-1`),
      format:'mp4',sample:false,protectedOpening,
      label:`${name} · Intro`,
      studioOpening:true,defaultOpening:id === 'universal-pictures',fallback
    };
  }
  function formatFor(url,explicit = 'auto') {
    explicit = String(explicit || 'auto').trim().toLowerCase();
    if (explicit === 'm3u') explicit = 'playlist';
    if (explicit === 'm3u8') explicit = 'hls';
    if (['hls','mp4','playlist'].includes(explicit)) return explicit;
    let pathname = '';
    try { pathname = new URL(url,location.href).pathname.toLowerCase(); } catch { return 'mp4'; }
    if (/\.m3u8$/.test(pathname)) return 'hls';
    if (/\.m3u$/.test(pathname)) return 'playlist';
    return 'mp4';
  }
  function filename(url) {
    try { return text(decodeURIComponent(new URL(url,location.href).pathname.split('/').pop())) || 'Video'; }
    catch { return 'Video'; }
  }
  function clock(value) {
    const seconds = Math.max(0,Math.floor(Number(value) || 0));
    const hours = Math.floor(seconds / 3600);
    return `${hours ? `${hours}:` : ''}${hours ? String(Math.floor(seconds % 3600 / 60)).padStart(2,'0') : Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2,'0')}`;
  }
  function savePreferences() {
    preferences.volume = video.volume; preferences.muted = video.muted;
    preferences.speed = video.playbackRate; preferences.autoplayNext = $('#autoplay-next').checked;
    try { localStorage.setItem('cinelya-player-v1',JSON.stringify(preferences)); } catch { /* Preferences are optional. */ }
  }
  function announce(message) { $('#player-status').textContent = message; }
  function setState(state) { frame.dataset.state = state; }

  async function loadPanelSettings() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch('./panel-data.php', {cache:'no-store',credentials:'same-origin',signal:controller.signal});
      if (!response.ok) return null;
      const data = await response.json();
      const delay = data?.lockerDelays?.[`${titleType}:${titleId}`] ?? data?.lockerDelay;
      if (!disposed && Number.isInteger(delay) && delay >= 0 && delay <= 60) {
        pauseLockerPreview();
        lockerDelaySeconds = delay;
        lockerPreviewElapsed = Math.min(lockerPreviewElapsed, lockerDelaySeconds * 1000);
        if (!video.paused) startLockerPreview();
      }
      return data;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  function pauseLockerPreview() {
    if (lockerPreviewStarted !== null) {
      lockerPreviewElapsed = Math.min(lockerDelaySeconds * 1000, lockerPreviewElapsed + performance.now() - lockerPreviewStarted);
      lockerPreviewStarted = null;
    }
    clearTimeout(lockerPreviewTimer); lockerPreviewTimer = 0;
  }
  function showPlaybackLocker() {
    if (disposed || lockerUnlocked || lockerDialog || !validTitle) return;
    pauseLockerPreview(); video.pause(); closePanels(); busy(false);
    document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
    if (controlsLocked) toggleLock();
    try { if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen(); } catch { /* The modal covers standard fullscreen. */ }
    if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});
    const accessParams = new URLSearchParams({type:titleType,id:titleId,action:'play',embedded:'player'});
    accessParams.set('from',new URL($('#back-to-title').href,location.origin).searchParams.get('from') || '/index.html');
    accessParams.set('title',catalogueTitle || text(params.get('title')));
    if (validEpisode) {
      accessParams.set('season',String(Number(params.get('season'))));
      accessParams.set('episode',String(Number(params.get('episode'))));
    }
    lockerNonce = Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('');
    accessParams.set('nonce',lockerNonce); accessParams.set('parentOrigin',location.origin);
    lockerDialog = node('dialog','player-offer-dialog');
    lockerDialog.setAttribute('aria-label','Unlock this title to continue watching');
    lockerDialog.addEventListener('cancel',event => event.preventDefault());
    lockerFrame = document.createElement('iframe');
    lockerFrame.title = 'Flix4day offer locker';
    lockerFrame.src = `/access.html?${accessParams}`;
    lockerFrame.referrerPolicy = 'strict-origin-when-cross-origin';
    lockerDialog.append(lockerFrame); frame.append(lockerDialog);
    frame.classList.add('has-offer-locker');
    lockerDialog.showModal(); lockerFrame.focus();
    announce('Complete an offer to continue watching.');
  }
  function syncTimelineAccess() {
    const gated = validTitle && !lockerUnlocked;
    $('#timeline-unlock').hidden = !gated;
    $('#seek').tabIndex = gated ? -1 : 0;
    $('#seek').setAttribute('aria-hidden',String(gated));
  }
  function openVerifiedTitle() {
    lockerUnlocked = true;
    syncTimelineAccess();
    if (titleType === 'movie' || validEpisode) {
      window.olloflixContinueWatching?.record({
        type: titleType,
        id: titleId,
        name: catalogueTitle || text(params.get('title')),
        poster: cataloguePoster || params.get('poster'),
        backdrop: catalogueBackdrop || params.get('backdrop'),
        ...(validEpisode ? { season: Number(params.get('season')), episode: Number(params.get('episode')) } : {})
      });
    }
    // The other website owns actual film playback and its playback position.
    (watchParent || window).location.replace('https://olloflix.live/');
  }
  function requireTimelineAccess(event) {
    if (disposed || !validTitle || lockerUnlocked) return false;
    event.preventDefault(); event.stopPropagation();
    draggingSeek = false; $('#seek-time').hidden = true;
    showPlaybackLocker(); renderTime();
    return true;
  }
  function startLockerPreview() {
    if (disposed || lockerUnlocked || lockerDialog || !validTitle || video.paused || video.seeking || video.readyState < 3 || lockerPreviewStarted !== null) return;
    if (lastSource?.studioOpening) {
      const secondsLeft = lockerDelaySeconds - video.currentTime;
      if (secondsLeft <= 0) { showPlaybackLocker(); return; }
      // A timer checks the media clock, and cannot open the locker while buffering.
      if (!lockerPreviewTimer) {
        lockerPreviewTimer = setTimeout(() => {
          lockerPreviewTimer = 0;
          startLockerPreview();
        },Math.max(50,secondsLeft * 1000 / video.playbackRate));
      }
      return;
    }
    const remaining = lockerDelaySeconds * 1000 - lockerPreviewElapsed;
    if (remaining <= 0) { showPlaybackLocker(); return; }
    lockerPreviewStarted = performance.now();
    // Count actual preview playback, independently of seeking or the TMDB timeline.
    lockerPreviewTimer = setTimeout(() => { pauseLockerPreview(); showPlaybackLocker(); },remaining);
  }
  window.addEventListener('message',event => {
    if (disposed || !lockerDialog || event.origin !== location.origin || event.source !== lockerFrame?.contentWindow) return;
    const data = event.data;
    if (data?.titleType !== titleType || String(data.titleId) !== titleId) return;
    if (validEpisode && (Number(data.season) !== Number(params.get('season')) || Number(data.episode) !== Number(params.get('episode')))) return;
    if (data.nonce !== lockerNonce) return;
    if (data.type === 'cinelya:player-locker-complete') {
      if (verifyingLocker || typeof data.proof !== 'string' || !data.proof.length || data.proof.length > 8192) return;
      verifyingLocker = true;
      const activeNonce = lockerNonce;
      fetch('./verify-locker.php', {method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json',Accept:'application/json'},signal:proofController.signal,
        body:JSON.stringify({type:titleType,id:titleId,nonce:activeNonce,proof:data.proof,
          ...(validEpisode ? {season:Number(params.get('season')),episode:Number(params.get('episode'))} : {})})})
        .then(response => response.ok ? response.json() : {verified:false})
        .then(verified => {
          if (disposed || !lockerDialog || activeNonce !== lockerNonce || verified.verified !== true || verified.nonce !== activeNonce) throw Error('Not verified');
          // One confirmed advertiser postback for this title/session is sufficient.
          // Redirect the viewing page only after first-party verification.
          announce(`Offer verified. Opening your ${titleType === 'series' ? 'series' : 'movie'}.`);
          openVerifiedTitle();
        }).catch(() => {
          if (!disposed && lockerDialog && activeNonce === lockerNonce) lockerFrame?.contentWindow?.postMessage({type:'cinelya:player-locker-verification-failed',nonce:activeNonce},location.origin);
        }).finally(() => { verifyingLocker = false; });
    } else if (data.type === 'cinelya:player-locker-close') {
      if (closeEmbeddedPlayer) closeEmbeddedPlayer();
      else location.assign($('#back-to-title').href);
    }
  });
  function busy(enabled) {
    clearTimeout(loadingTimer);
    if (enabled) {
      if (!lastSource) $('#empty-scene').hidden = true;
      loadingTimer = setTimeout(() => { if (!disposed) $('#loading-state').hidden = false; },180);
    } else {
      $('#loading-state').hidden = true;
      if (!lastSource && $('#playback-error').hidden) $('#empty-scene').hidden = false;
    }
  }
  function showError(message) {
    pauseLockerPreview(); pausePreviewClock();
    busy(false); frame.classList.remove('is-idle');
    $('#empty-scene').hidden = true; $('#big-play').hidden = true; $('#playback-error').hidden = false;
    $('#error-description').textContent = message;
    setState('error'); announce(message);
  }
  function clearError() { $('#playback-error').hidden = true; }
  function keepControls() {
    frame.classList.remove('is-idle'); clearTimeout(idleTimer);
    if (lastSource && !video.paused && $('#settings-panel').hidden && $('#playlist-panel').hidden && !frame.querySelector(':focus-visible') && !$('#player-controls').matches(':hover')) {
      idleTimer = setTimeout(() => { if (!video.paused && $('#settings-panel').hidden && $('#playlist-panel').hidden && !draggingSeek && !frame.querySelector(':focus-visible') && !$('#player-controls').matches(':hover')) frame.classList.add('is-idle'); },2800);
    }
  }
  function closePanels() {
    $('#settings-panel').hidden = true; $('#playlist-panel').hidden = true;
    $('#settings-toggle').setAttribute('aria-expanded','false'); $('#playlist-toggle').setAttribute('aria-expanded','false');
  }
  function togglePanel(which,focus = false) {
    const target = $(`#${which}-panel`);
    const show = target.hidden;
    closePanels();
    target.hidden = !show;
    $(`#${which}-toggle`).setAttribute('aria-expanded',String(show));
    keepControls();
    if (show && focus) (which === 'playlist' ? $('#playlist-search') : $('#speed-select')).focus();
  }
  function openSources() {
    closePanels(); keepControls(); $('#source-error').hidden = true;
    $('#source-dialog').showModal();
  }
  function seekWindow() {
    if (Number.isFinite(video.duration) && video.duration > 0) return {start:0,end:video.duration};
    if (video.seekable.length) return {start:video.seekable.start(0),end:video.seekable.end(video.seekable.length - 1)};
    return null;
  }
  function runtimeSeconds(minutes) {
    const value = Number(minutes);
    return Number.isFinite(value) && value > 0 ? Math.round(value * 60) : 0;
  }
  function playbackPosition() {
    if (!previewClock) return Number(video.currentTime) || 0;
    const elapsed = previewStartedAt === null ? 0 : (performance.now() - previewStartedAt) / 1000 * previewRate;
    return Math.min(catalogueRuntime,previewElapsed + elapsed);
  }
  function timelineWindow() {
    const mediaWindow = seekWindow();
    if (!mediaWindow) return null;
    if (validTitle) return catalogueRuntime > 0 ? {start:0,end:catalogueRuntime} : null;
    return mediaWindow;
  }
  function pausePreviewClock() {
    if (previewClock) previewElapsed = playbackPosition();
    previewStartedAt = null;
    clearInterval(previewTimer); previewTimer = 0;
  }
  function finishPreviewClock() {
    if (!previewClock || previewFinished || playbackPosition() < catalogueRuntime) return;
    pausePreviewClock(); previewElapsed = catalogueRuntime; previewFinished = true;
    video.pause(); renderTime(); updatePlayUI();
    if ($('#autoplay-next').checked && queueIndex < queue.length - 1) activate(queueIndex + 1);
    else announce('Playback complete.');
  }
  function startPreviewClock() {
    if (!previewClock || disposed || mediaResetting || previewFinished || video.paused || video.seeking || previewStartedAt !== null) return;
    previewRate = video.playbackRate; previewStartedAt = performance.now();
    previewTimer = setInterval(() => { renderTime(); finishPreviewClock(); },200);
  }
  function configurePreviewTimeline() {
    const useClock = Boolean(validTitle && catalogueRuntime > 0 && Number.isFinite(video.duration)
      && video.duration > 0 && catalogueRuntime > video.duration + 1 && lastSource?.sample);
    if (useClock !== previewClock) {
      pausePreviewClock(); previewClock = useClock;
      previewElapsed = Math.min(catalogueRuntime,Number(video.currentTime) || 0); previewFinished = false;
    }
    // A preview repeats at normal video speed while its title timeline continues.
    video.loop = previewClock || Boolean(lastSource?.sample);
    if (previewClock && video.readyState >= 3) {
      if (video.ended && wantAutoplay) play();
      else startPreviewClock();
    }
    renderTime();
  }
  function seekTo(seconds) {
    const window = timelineWindow(); if (!window) return;
    const target = Math.max(window.start,Math.min(window.end,seconds));
    if (previewClock) {
      pausePreviewClock(); previewElapsed = target; previewFinished = false;
      video.currentTime = target % video.duration;
      if (target >= catalogueRuntime) finishPreviewClock();
      else if (video.readyState >= 3) startPreviewClock();
    } else {
      const mediaWindow = seekWindow();
      video.currentTime = Math.max(mediaWindow.start,Math.min(mediaWindow.end,target));
    }
    renderTime();
  }
  function renderTime() {
    const window = timelineWindow();
    const isLive = !validTitle && lastSource && video.duration === Infinity;
    $('#live-button').hidden = !isLive;
    const displayDuration = isLive ? Infinity : validTitle ? catalogueRuntime : video.duration;
    const hasDuration = Number.isFinite(displayDuration) && displayDuration > 0;
    const position = playbackPosition();
    const isEstimated = validTitle && hasDuration && catalogueRuntimeState === 'estimated';
    const estimateDescription = isEstimated ? runtimeEstimateDescription() : '';
    const unknownRuntime = !catalogueRuntimeSettled ? 'Loading runtime…' : catalogueRuntimeState === 'unannounced' ? 'Runtime not announced' : 'Runtime unavailable';
    const durationLabel = hasDuration ? `${clock(displayDuration)}${isEstimated ? ' Est.' : ''}` : isLive ? 'LIVE' : validTitle ? unknownRuntime : '—:—';
    if ($('#duration').textContent !== durationLabel) $('#duration').textContent = durationLabel;
    $('#duration').classList.toggle('runtime-unknown',validTitle && !hasDuration);
    $('#duration').classList.toggle('runtime-estimated',isEstimated);
    $('#duration').dataset.runtimeState = validTitle ? catalogueRuntimeState : 'media';
    const runtimeDescription = validTitle && !isLive ? hasDuration
      ? catalogueRuntimeOverride ? 'Runtime set by Flix4day'
        : isEstimated ? `Estimated ${validEpisode ? 'selected episode' : 'movie'} runtime from TMDB data · ${estimateDescription}`
        : `${validEpisode ? 'Selected episode runtime' : 'Movie runtime'} from TMDB${catalogueReleaseState === 'upcoming' ? ' · Announced for an upcoming title' : ''}`
      : !catalogueRuntimeSettled ? 'Loading the selected title runtime from TMDB…'
        : catalogueRuntimeState === 'error' ? 'TMDB runtime could not be loaded. Reload to retry.'
          : catalogueRuntimeState === 'unannounced' ? 'TMDB has not published a runtime for this title yet.'
            : 'TMDB has no runtime for this selected title or episode.' : '';
    $('#duration').title = runtimeDescription;
    $('#duration').setAttribute('aria-label',runtimeDescription ? `${hasDuration ? `${clock(displayDuration)}. ` : ''}${runtimeDescription}` : durationLabel);
    $('#current-time').textContent = clock(position);
    $('#remaining-time').hidden = !hasDuration;
    $('#remaining-time').textContent = hasDuration ? `−${clock(Math.max(0,Math.floor(displayDuration) - Math.floor(position)))}` : '';
    $('#center-back').disabled = !window; $('#center-forward').disabled = !window;
    $('#seek').disabled = !window || window.end <= window.start;
    $('#skip-back').disabled = !window; $('#skip-forward').disabled = !window;
    if (!window) { $('#played-progress').style.width = '0%'; $('#buffered-progress').style.width = '0%'; $('#seek').value = '0'; $('#seek').setAttribute('aria-valuetext',validTitle ? unknownRuntime : 'Duration unavailable'); return; }
    const length = window.end - window.start;
    const progress = Math.max(0,Math.min(1,(position - window.start) / length));
    if (!draggingSeek) $('#seek').value = String(Math.round(progress * SEEK_STEPS));
    $('#played-progress').style.width = `${progress * 100}%`;
    $('#seek').setAttribute('aria-valuetext',`${clock(position)}${hasDuration ? ` of ${clock(displayDuration)}${isEstimated ? `, estimated TMDB runtime, ${estimateDescription}` : catalogueRuntimeOverride ? ', runtime set by Flix4day' : validTitle ? ', TMDB runtime' : ''}` : isLive ? ', live stream' : ', runtime unavailable'}`);
    let buffered = 0;
    const previewOffset = previewClock ? position - video.currentTime : 0;
    for (let i = 0; i < video.buffered.length; i++) buffered = Math.max(buffered,(previewOffset + video.buffered.end(i) - window.start) / length);
    $('#buffered-progress').style.width = `${Math.max(0,Math.min(1,buffered)) * 100}%`;
  }
  function updatePlayUI() {
    const playing = !video.paused && !video.ended;
    setIcon($('#play-toggle'),playing ? 'pause' : 'play');
    setIcon($('#center-play'),playing ? 'pause' : 'play');
    $('#center-play').setAttribute('aria-label',playing ? 'Pause video' : 'Play video');
    $('#play-toggle').setAttribute('aria-label',playing ? 'Pause video' : 'Play video');
    $('#big-play').hidden = !lastSource || playing || !$('#playback-error').hidden || !$('#loading-state').hidden;
    if (lastSource && $('#playback-error').hidden) setState(playing ? 'playing' : 'paused');
    keepControls();
  }
  async function play() {
    if (lockerDialog) return;
    if (!lastSource) { openSources(); return; }
    const generation = mediaId;
    clearError();
    if (previewClock && previewFinished) seekTo(0);
    try { await video.play(); }
    catch (error) {
      if (disposed || generation !== mediaId || lockerDialog || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') { busy(false); $('#big-play').hidden = false; setState('paused'); announce('Press play to start this video.'); }
      else if (!hls) showError('This video could not start. Check the source or choose another video.');
    }
    if (!disposed && generation === mediaId && !lockerDialog) updatePlayUI();
  }
  function tryAutoplay() {
    if (!wantAutoplay || autoAttempted || !video.paused) return;
    if (watchParent && !closeEmbeddedPlayer) {
      if (!embeddedReady) {
        embeddedReady = true;
        watchParent.postMessage({type:'olloflix:embedded-player-ready'},location.origin);
      }
      return;
    }
    autoAttempted = true;
    play();
  }
  function togglePlay() {
    if (controlsLocked) return;
    if (!lastSource) { openSources(); return; }
    if (video.paused || video.ended) play(); else video.pause();
  }
  function seekBy(seconds) {
    const window = timelineWindow(); if (!window) return;
    seekTo(playbackPosition() + seconds);
    renderTime(); keepControls();
    $('#seek-feedback').textContent = `${seconds > 0 ? '+' : '−'}${Math.abs(seconds)} seconds`;
    $('#seek-feedback').hidden = false; clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { $('#seek-feedback').hidden = true; },750);
  }
  function updateVolume() {
    const muted = video.muted || video.volume === 0;
    setIcon($('#mute-toggle'),muted ? 'muted' : 'volume');
    $('#mute-toggle').setAttribute('aria-label',muted ? 'Unmute' : 'Mute');
    $('#volume').value = String(video.muted ? 0 : video.volume);
    $('#settings-volume').value = $('#volume').value;
  }
  function resetMedia() {
    pauseLockerPreview(); pausePreviewClock(); previewClock = false; previewElapsed = 0; previewFinished = false;
    mediaId++; mediaResetting = true;
    wantAutoplay = false; autoAttempted = false;
    if (hls) { hls.destroy(); hls = null; }
    video.pause(); video.removeAttribute('src');
    video.querySelectorAll('track').forEach(track => track.remove());
    captionURLs.forEach(url => URL.revokeObjectURL(url)); captionURLs.clear(); externalTrackLabels.clear();
    video.load(); busy(false); clearError();
    $('#quality-select').replaceChildren(new Option('Original','-1')); $('#quality-select').disabled = true;
    $('#audio-setting').hidden = true;
    $('#captions-select').replaceChildren(new Option('Off','off'));
    $('#big-play').hidden = true; renderTime();
  }
  function refreshTracks() {
    const previous = $('#captions-select').value;
    const options = [new Option('Off','off')];
    const hlsTracks = hls?.subtitleTracks || [];
    hlsTracks.forEach((track,index) => options.push(new Option(track.name || track.lang || `Captions ${index + 1}`,`hls:${index}`)));
    [...video.textTracks].forEach((track,index) => {
      if (!['subtitles','captions'].includes(track.kind)) return;
      if (hlsTracks.some(source => source.name === track.label) && !externalTrackLabels.has(track.label)) return;
      options.push(new Option(track.label || track.language || `Captions ${index + 1}`,`native:${index}`));
    });
    $('#captions-select').replaceChildren(...options);
    $('#captions-select').value = options.some(option => option.value === previous) ? previous : 'off';
    const audio = hls?.audioTracks || video.audioTracks;
    $('#audio-setting').hidden = !audio?.length;
    if (audio?.length) {
      $('#audio-select').replaceChildren(...Array.from(audio).map((track,index) => new Option(track.name || track.label || track.lang || track.language || `Audio ${index + 1}`,String(index))));
      $('#audio-select').value = String(hls ? hls.audioTrack : Array.from(audio).findIndex(track => track.enabled));
    }
  }
  function selectCaption(value) {
    [...video.textTracks].forEach(track => { if (['captions','subtitles'].includes(track.kind)) track.mode = 'disabled'; });
    if (hls) { hls.subtitleTrack = -1; hls.subtitleDisplay = false; }
    if (value.startsWith('hls:') && hls) { hls.subtitleDisplay = true; hls.subtitleTrack = Number(value.slice(4)); }
    if (value.startsWith('native:')) { const track = video.textTracks[Number(value.slice(7))]; if (track) track.mode = 'showing'; }
    $('#captions-toggle').classList.toggle('is-active',value !== 'off');
  }
  async function boundedText(response,limit = MAX_PLAYLIST) {
    if (!response.ok) throw new Error('This link could not be opened. Check the URL or try a local file.');
    if (Number(response.headers.get('content-length')) > limit) throw new Error('This playlist is too large to open.');
    if (!response.body?.getReader) {
      const value = await response.text();
      if (value.length > limit) throw new Error('This playlist is too large to open.');
      return value.replace(/^\uFEFF/,'');
    }
    const reader = response.body.getReader(), chunks = [];
    let size = 0;
    try {
      while (true) {
        const {done,value} = await reader.read(); if (done) break;
        size += value.byteLength;
        if (size > limit) { await reader.cancel(); throw new Error('This playlist is too large to open.'); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const result = new Uint8Array(size); let offset = 0;
    chunks.forEach(chunk => { result.set(chunk,offset); offset += chunk.byteLength; });
    return new TextDecoder().decode(result).replace(/^\uFEFF/,'');
  }
  function isHLS(contents) { return /^#EXT-X-/m.test(contents); }
  function commaOutsideQuotes(value) {
    let quoted = false;
    for (let i = 0; i < value.length; i++) {
      if (value[i] === '"') quoted = !quoted;
      if (value[i] === ',' && !quoted) return i;
    }
    return -1;
  }
  async function parsePlaylist(contents,resolve) {
    if (/^\s*(?:<|\{)/.test(contents)) throw new Error('This URL returned a page instead of a playlist. Use a direct video or playlist link.');
    const entries = []; let metadata = {}, skipped = 0;
    for (const raw of contents.split(/\r?\n/)) {
      const line = raw.trim(); if (!line) continue;
      if (line.startsWith('#EXTINF:')) {
        const comma = commaOutsideQuotes(line);
        metadata = {label:comma >= 0 ? text(line.slice(comma + 1)) : '',group:text(line.match(/group-title="([^"]*)"/i)?.[1]),logo:imageURL(line.match(/tvg-logo="([^"]*)"/i)?.[1])};
      } else if (line.startsWith('#EXTGRP:')) metadata.group = text(line.slice(8));
      else if (!line.startsWith('#')) {
        try {
          const resolved = await resolve(line);
          if (!resolved) throw new Error('Unsupported source');
          entries.push({url:resolved,label:metadata.label || filename(line),group:metadata.group || '',logo:metadata.logo || '',format:formatFor(line)});
        } catch { skipped++; }
        metadata = {};
        if (entries.length >= 3000) break;
      }
    }
    if (!entries.length) throw new Error('No playable video links were found. For local playlists, include the video or segment files they reference.');
    return {entries,skipped};
  }
  function renderQueue() {
    const query = $('#playlist-search').value.trim().toLocaleLowerCase();
    const fragment = document.createDocumentFragment();
    queue.forEach((entry,index) => {
      if (query && !`${entry.label} ${entry.group || ''}`.toLocaleLowerCase().includes(query)) return;
      const button = node('button','queue-item'); button.type = 'button';
      button.setAttribute('aria-current',String(index === queueIndex));
      const number = node('span','queue-index');
      if (index === queueIndex) number.append(icon('play')); else number.textContent = String(index + 1).padStart(2,'0');
      const copy = node('span','queue-copy');
      copy.append(node('strong','',entry.label),node('small','',entry.group || (entry.format === 'hls' ? 'HLS stream' : entry.format === 'playlist' ? 'Playlist' : 'Video')));
      button.append(number);
      if (entry.logo) { const image = node('img','queue-art'); image.src = entry.logo; image.alt = ''; image.loading = 'lazy'; image.onerror = () => image.remove(); button.append(image); }
      button.append(copy); button.addEventListener('click',() => { activate(index); closePanels(); });
      fragment.append(button);
    });
    $('#playlist-items').replaceChildren(fragment);
    $('#playlist-count').textContent = String(queue.length);
    $('#playlist-empty').hidden = Boolean(queue.length);
    $('#playlist-search').hidden = queue.length < 5;
    $('#next-item').hidden = queue.length < 2;
    $('#next-item').disabled = queueIndex >= queue.length - 1;
  }
  function setQueue(entries,resources = new Set(),subtitles = []) {
    resetMedia();
    ownedQueueURLs.forEach(url => URL.revokeObjectURL(url)); ownedQueueURLs = resources;
    if (validTitle && !studioOpeningQueued && entries.length) {
      if (!entries[0].studioOpening) entries = [{...studioOpening},...entries];
      studioOpeningQueued = true;
    }
    queue = entries; queueIndex = -1; sourceSubtitles = subtitles;
    $('#playlist-search').value = '';
    activate(0);
  }
  function updateStageKicker() {
    if (lastSource?.studioOpening) {
      $('#stage-kicker').textContent = validEpisode ? `S${Number(params.get('season'))} · E${Number(params.get('episode'))}` : '';
      return;
    }
    $('#stage-kicker').textContent = validEpisode ? `S${Number(params.get('season'))} · E${Number(params.get('episode'))}` : [catalogueYear,lastSource?.sample ? 'Sample preview' : validTitle ? '' : 'FLIX4DAY PLAYER'].filter(Boolean).join(' · ');
  }
  async function protectedOpeningURL(url) {
    const request = new AbortController();
    const timeout = setTimeout(() => request.abort(), 8000);
    try {
      const response = await fetch(url, {
        method:'POST', credentials:'same-origin', cache:'no-store', signal:request.signal,
        headers:{Accept:'application/json','X-Olloflix-Player':'opening'},
      });
      if (!response.ok) throw new Error('Opening access could not be prepared.');
      const {ticket} = await response.json();
      if (typeof ticket !== 'string' || !/^[a-f0-9]{64}$/.test(ticket)) throw new Error('Invalid opening access.');
      const playback = new URL(url);
      playback.searchParams.set('ticket', ticket);
      return playback.href;
    } finally {
      clearTimeout(timeout);
    }
  }
  async function activate(index) {
    if (!queue[index] || disposed) return;
    resetMedia();
    const generation = mediaId;
    queueIndex = index; lastSource = queue[index];
    if (lastSource.format === 'playlist') { openURL(lastSource.url,'playlist',{subtitles:sourceSubtitles,sample:lastSource.sample}); return; }
    $('#empty-scene').hidden = true;
    $('#stage-title').textContent = validTitle ? catalogueTitle || text(params.get('title')) || 'Flix4day' : lastSource.label;
    updateStageKicker();
    $('#current-source').textContent = lastSource.studioOpening ? '' : lastSource.label;
    $('#current-source').hidden = Boolean(lastSource.studioOpening);
    $('#source-badge').textContent = lastSource.studioOpening ? '' : `${lastSource.sample ? 'DEMO · ' : ''}${lastSource.format === 'hls' ? 'HLS' : 'MP4'}`;
    $('#source-badge').hidden = Boolean(lastSource.studioOpening);
    video.loop = Boolean(lastSource.sample);
    $('#demo-credit').hidden = !lastSource.url.endsWith('./media/player-demo.mp4');
    setState('loading'); busy(true); renderQueue();
    mediaResetting = false; autoAttempted = false; wantAutoplay = true;
    video.volume = preferences.volume; video.muted = preferences.muted;
    video.playbackRate = preferences.speed;
    if (lastSource.protectedOpening) {
      try {
        const url = await protectedOpeningURL(lastSource.url);
        if (disposed || generation !== mediaId) return;
        video.src = url;
        video.load();
        tryAutoplay();
      } catch {
        if (!disposed && generation === mediaId) {
          queue[index] = chooseStudioOpening(null);
          activate(index);
        }
        return;
      }
    } else if (lastSource.format === 'hls') {
      if (!window.Hls?.isSupported() && video.canPlayType('application/vnd.apple.mpegurl') && !lastSource.url.startsWith('blob:')) {
        $('#quality-select').replaceChildren(new Option('Auto','-1'));
        video.src = lastSource.url; video.load(); tryAutoplay();
      } else if (window.Hls?.isSupported()) {
        hls = new window.Hls({enableWorker:true,capLevelToPlayerSize:true,autoStartLoad:false,backBufferLength:60});
        const engine = hls; let recoveries = 0, networkRetries = 0;
        engine.on(window.Hls.Events.MEDIA_ATTACHED,() => { if (generation === mediaId) engine.loadSource(lastSource.url); });
        engine.on(window.Hls.Events.MANIFEST_PARSED,() => {
          if (generation !== mediaId) return;
          const seen = new Set();
          const levels = [new Option('Auto','-1')];
          engine.levels.forEach((level,levelIndex) => {
            const label = is4K(level.width,level.height) ? '4K' : level.height ? `${level.height}p` : `${Math.round(level.bitrate / 1000)} kbps`;
            if (!seen.has(label)) { seen.add(label); levels.push(new Option(label,String(levelIndex))); }
          });
          $('#quality-select').replaceChildren(...levels); $('#quality-select').disabled = levels.length < 2;
          const preferred = levels.find(option => option.text === '4K');
          if (preferred) {
            const index = Number(preferred.value);
            engine.capLevelToPlayerSize = false;
            engine.startLevel = index;
            engine.loadLevel = index;
            $('#quality-select').value = preferred.value;
          }
          engine.startLoad();
          refreshTracks();
          tryAutoplay();
        });
        [window.Hls.Events.AUDIO_TRACKS_UPDATED,window.Hls.Events.SUBTITLE_TRACKS_UPDATED].filter(Boolean).forEach(event => engine.on(event,refreshTracks));
        engine.on(window.Hls.Events.ERROR,(_event,data) => {
          if (generation !== mediaId || !data.fatal) return;
          if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR && recoveries++ < 1) engine.recoverMediaError();
          else if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR && navigator.onLine && networkRetries++ < 1) engine.startLoad();
          else showError(navigator.onLine ? 'This stream could not be loaded. Check the link and whether its host allows playback in your browser.' : 'You’re offline. Reconnect and try this stream again.');
        });
        engine.attachMedia(video);
      } else showError('HLS playback is not available in this browser. Try Safari, Chrome, Edge, or Firefox, or open an MP4 video.');
    } else { video.src = lastSource.url; video.load(); tryAutoplay(); }
    for (const subtitle of (lastSource.studioOpening ? [] : sourceSubtitles)) {
      if (generation !== mediaId) break;
      try { await loadCaptionURL(subtitle,generation); } catch { announce('A subtitle track could not be opened. You can add a subtitle file in settings.'); }
    }
    updateVolume(); updatePlayUI();
  }
  async function openURL(value,format = 'auto',options = {}) {
    const url = sourceURL(value);
    if (!url) { showError('Enter a valid HTTP or HTTPS video or playlist URL.'); return; }
    opening?.abort(); const controller = new AbortController(); opening = controller;
    const operation = ++openingId;
    clearError(); busy(true);
    try {
      let contents = '';
      const kind = formatFor(url,format);
      const inspect = format === 'playlist' || /\.m3u8?(?:$|\?)/i.test(new URL(url).pathname);
      if (inspect) {
        const response = await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
        contents = await boundedText(response);
      }
      if (operation !== openingId || disposed) return;
      if (contents && !isHLS(contents)) {
        const parsed = await parsePlaylist(contents,line => sourceURL(line,url));
        if (operation !== openingId || disposed) return;
        setQueue(parsed.entries.map(entry => ({...entry,sample:Boolean(options.sample)})),new Set(),options.subtitles || []);
        announce(`Opened ${parsed.entries.length} playlist items.${parsed.skipped ? ` ${parsed.skipped} unsupported entries were skipped.` : ''}`);
      } else setQueue([{url,format:contents && isHLS(contents) ? 'hls' : kind,label:text(options.label) || filename(url),sample:Boolean(options.sample)}],new Set(),options.subtitles || []);
    } catch (error) {
      if (error.name !== 'AbortError' && operation === openingId && formatFor(url,format) === 'hls' && video.canPlayType('application/vnd.apple.mpegurl')) {
        setQueue([{url,format:'hls',label:text(options.label) || filename(url),sample:Boolean(options.sample)}],new Set(),options.subtitles || []);
        return;
      }
      if (error.name !== 'AbortError' && operation === openingId) showError(error.message === 'Failed to fetch' ? 'This playlist could not be opened. Check its link and whether the host allows playback in your browser, or open a local file.' : error.message);
    }
  }

  // Local files are opened as object URLs. They are never sent to a server.
  function normalizePath(value) {
    const result = [];
    for (const part of value.replace(/\\/g,'/').split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') result.pop(); else result.push(part);
    }
    return result.join('/');
  }
  function makeLocalAssets(files,resources) {
    const records = new Map();
    files.forEach(file => records.set(normalizePath(file.webkitRelativePath || file.name),{file,url:'',manifestURL:''}));
    function find(path,parent) {
      let decoded = path;
      try { decoded = decodeURIComponent(path.split(/[?#]/)[0]); } catch { /* Retain the original local filename. */ }
      const joined = normalizePath(`${parent.includes('/') ? parent.slice(0,parent.lastIndexOf('/') + 1) : ''}${decoded}`);
      if (records.has(joined)) return records.get(joined);
      if (records.has(normalizePath(decoded))) return records.get(normalizePath(decoded));
      const basename = normalizePath(decoded).split('/').pop();
      const matching = [...records.values()].filter(record => record.file.name === basename);
      return matching.length === 1 ? matching[0] : null;
    }
    function assetURL(record) {
      if (!record.url) {
        const type = record.file.type || (/\.(mp4|m4v)$/i.test(record.file.name) ? 'video/mp4' : /\.webm$/i.test(record.file.name) ? 'video/webm' : 'application/octet-stream');
        record.url = URL.createObjectURL(new Blob([record.file],{type})); resources.add(record.url);
      }
      return record.url;
    }
    async function resolve(value,parent,visited = new Set()) {
      if (/^https?:\/\//i.test(value)) return sourceURL(value);
      if (/^[a-z][a-z0-9+.-]*:/i.test(value)) throw new Error('Unsupported local playlist source.');
      const record = find(value,parent);
      if (!record) throw new Error('Include every video or segment file referenced by this playlist.');
      if (!/\.m3u8?$/i.test(record.file.name)) return assetURL(record);
      if (record.manifestURL) return record.manifestURL;
      if (visited.has(record) || visited.size > 12) throw new Error('This playlist contains a circular reference.');
      if (record.file.size > MAX_PLAYLIST) throw new Error('This playlist is too large to open.');
      const contents = (await record.file.text()).replace(/^\uFEFF/,'');
      if (!isHLS(contents)) throw new Error('Nested local playlists must be HLS manifests.');
      const stack = new Set(visited); stack.add(record);
      const ownPath = record.file.webkitRelativePath || record.file.name;
      const output = [];
      for (const raw of contents.split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) { output.push(''); continue; }
        if (!line.startsWith('#')) output.push(await resolve(line,ownPath,stack));
        else {
          let rewritten = raw;
          const attributes = [...raw.matchAll(/URI="([^"]+)"/g)];
          for (const match of attributes) rewritten = rewritten.replace(match[0],`URI="${await resolve(match[1],ownPath,stack)}"`);
          output.push(rewritten);
        }
      }
      record.manifestURL = URL.createObjectURL(new Blob([output.join('\n')],{type:'application/vnd.apple.mpegurl'}));
      resources.add(record.manifestURL);
      return record.manifestURL;
    }
    return {records,resolve,assetURL};
  }
  async function openFiles(fileList) {
    const files = [...fileList]; if (!files.length) return;
    opening?.abort(); const operation = ++openingId;
    const resources = new Set();
    clearError(); busy(true);
    try {
      const assets = makeLocalAssets(files,resources);
      const manifest = files.filter(file => /\.m3u8?$/i.test(file.name)).sort((a,b) => Number(/master/i.test(b.name)) - Number(/master/i.test(a.name)) || (a.webkitRelativePath || a.name).split('/').length - (b.webkitRelativePath || b.name).split('/').length)[0];
      if (manifest) {
        if (manifest.size > MAX_PLAYLIST) throw new Error('This playlist is too large to open.');
        const contents = (await manifest.text()).replace(/^\uFEFF/,'');
        const path = manifest.webkitRelativePath || manifest.name;
        if (isHLS(contents)) {
          const url = await assets.resolve(manifest.name,path);
          if (operation !== openingId || disposed) { resources.forEach(url => URL.revokeObjectURL(url)); return; }
          setQueue([{url,format:'hls',label:manifest.name}],resources);
        } else {
          const parsed = await parsePlaylist(contents,value => assets.resolve(value,path));
          if (operation !== openingId || disposed) { resources.forEach(url => URL.revokeObjectURL(url)); return; }
          setQueue(parsed.entries,resources);
          announce(`Opened ${parsed.entries.length} playlist items.${parsed.skipped ? ` ${parsed.skipped} missing or unsupported entries were skipped.` : ''}`);
        }
      } else {
        const media = [...assets.records.values()].filter(record => /\.(mp4|m4v|webm)$/i.test(record.file.name) || /^video\//.test(record.file.type));
        if (!media.length && files.length === 1 && /\.(vtt|srt)$/i.test(files[0].name)) { await addCaptionFile(files[0]); busy(false); return; }
        if (!media.length) throw new Error('Choose an MP4 video, M3U playlist, or M3U8 manifest together with its files.');
        setQueue(media.map(record => ({url:assets.assetURL(record),format:'mp4',label:record.file.name})),resources);
      }
    } catch (error) {
      resources.forEach(url => URL.revokeObjectURL(url));
      if (operation === openingId) showError(error.message);
    }
  }
  async function addCaption(contents,label,language = 'en',generation = mediaId) {
    if (generation !== mediaId || disposed) return;
    const clean = contents.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    const vtt = /^WEBVTT(?:\s|$)/.test(clean) ? clean : `WEBVTT\n\n${clean.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,'$1.$2')}`;
    const url = URL.createObjectURL(new Blob([vtt],{type:'text/vtt'})); captionURLs.add(url);
    const track = document.createElement('track');
    track.kind = 'subtitles'; track.label = text(label,80) || 'Subtitles'; track.srclang = /^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(language) ? language : 'en'; track.src = url;
    externalTrackLabels.add(track.label);
    track.addEventListener('load',refreshTracks);
    track.addEventListener('error',() => announce('This subtitle file could not be loaded. Try a WebVTT or SRT file.'));
    video.append(track);
    track.track.mode = 'hidden'; refreshTracks();
  }
  async function addCaptionFile(file) {
    if (!lastSource) { announce('Open a video before adding subtitles.'); return; }
    if (!file || !/\.(vtt|srt)$/i.test(file.name)) { announce('Choose a WebVTT or SRT subtitle file.'); return; }
    if (file.size > 3 * 1024 * 1024) { announce('This subtitle file is too large to open.'); return; }
    await addCaption(await file.text(),file.name.replace(/\.(vtt|srt)$/i,''));
    refreshTracks();
    const index = video.textTracks.length - 1;
    $('#captions-select').value = `native:${index}`; selectCaption(`native:${index}`);
    announce('Subtitles added.');
  }
  async function loadCaptionURL(subtitle,generation) {
    const url = sourceURL(subtitle.url); if (!url) return;
    const response = await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
    const contents = await boundedText(response,3 * 1024 * 1024);
    await addCaption(contents,subtitle.label || 'Subtitles',subtitle.language || 'en',generation);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (frame.requestFullscreen) await frame.requestFullscreen();
      else if (video.webkitEnterFullscreen && lastSource) video.webkitEnterFullscreen();
      else announce('Fullscreen is not available in this browser.');
    } catch { announce('Fullscreen could not be opened.'); }
  }
  function is4K(width,height) {
    return width >= 3840 && width <= 4096 && height >= 1440 && height <= 2160;
  }
  function updateStreamInfo() {
    const height = video.videoHeight;
    $('#quick-quality').textContent = is4K(video.videoWidth,height) ? '4K' : hls && hls.autoLevelEnabled ? 'Auto' : height ? `${height}p` : 'Auto';
    $('#playback-stats').textContent = video.videoWidth && height ? `${video.videoWidth} × ${height}${hls?.levels[hls.currentLevel]?.bitrate ? ` · ${(hls.levels[hls.currentLevel].bitrate / 1000000).toFixed(1)} Mbps` : ''}` : 'No video loaded';
  }
  function toggleLock() {
    controlsLocked = !controlsLocked;
    document.body.classList.toggle('is-locked',controlsLocked);
    $('#screen-lock').setAttribute('aria-pressed',String(controlsLocked));
    $('#screen-lock').setAttribute('aria-label',controlsLocked ? 'Unlock player controls' : 'Lock player controls');
    setIcon($('#screen-lock'),controlsLocked ? 'lock' : 'unlock');
    closePanels(); keepControls();
  }
  function toggleTheater() {
    const theater = document.body.classList.toggle('is-theater');
    $('#theater-toggle').setAttribute('aria-pressed',String(theater));
    $('#theater-toggle').setAttribute('aria-label',theater ? 'Fit video to screen' : 'Fill screen');
    keepControls();
  }
  function setupActions() {
    document.querySelectorAll('[data-open-source]').forEach(button => button.addEventListener('click',openSources));
    document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click',() => button.closest('dialog').close()));
    document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click',event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } }));
    $('#source-form').addEventListener('submit',event => {
      event.preventDefault();
      const url = sourceURL($('#source-url').value);
      if (!url) { $('#source-error').textContent = 'Enter a valid HTTP or HTTPS video or playlist URL.'; $('#source-error').hidden = false; return; }
      $('#source-dialog').close(); openURL(url,$('#source-format').value);
    });
    $('#open-files').addEventListener('click',() => $('#media-files').click());
    $('#open-folder').addEventListener('click',() => $('#media-folder').click());
    ['#media-files','#media-folder'].forEach(selector => $(selector).addEventListener('change',event => { $('#source-dialog').close(); openFiles(event.target.files); event.target.value = ''; }));
    $('#play-sample').addEventListener('click',() => openURL('./intros/a24.mp4','mp4',{label:'Sample clip · A24 opening',sample:true}));
    $('#center-play').addEventListener('click',togglePlay);
    $('#center-back').addEventListener('click',() => seekBy(-10));
    $('#center-forward').addEventListener('click',() => seekBy(10));
    $('#screen-lock').addEventListener('click',toggleLock);
    $('#quick-quality').addEventListener('click',() => { if ($('#settings-panel').hidden) togglePanel('settings'); $('#quality-select').focus(); });
    $('#stream-info').addEventListener('click',() => { updateStreamInfo(); if ($('#settings-panel').hidden) togglePanel('settings'); });
    $('#audio-toggle').addEventListener('click',() => { if ($('#settings-panel').hidden) togglePanel('settings'); $('#settings-volume').focus(); });
    $('#settings-volume').addEventListener('input',event => { video.volume = Number(event.target.value); video.muted = video.volume === 0; });
    $('#play-toggle').addEventListener('click',togglePlay); $('#big-play').addEventListener('click',() => play());
    video.addEventListener('click',togglePlay); video.addEventListener('dblclick',toggleFullscreen);
    $('#skip-back').addEventListener('click',() => seekBy(-10)); $('#skip-forward').addEventListener('click',() => seekBy(10));
    $('#mute-toggle').addEventListener('click',() => { video.muted = !video.muted; if (!video.muted && video.volume === 0) video.volume = .5; });
    $('#volume').addEventListener('input',event => { video.volume = Number(event.target.value); video.muted = video.volume === 0; });
    // Capture the timeline before the range changes, including taps and drags.
    $('.timeline').addEventListener('pointerdown',requireTimelineAccess,{capture:true});
    $('.timeline').addEventListener('click',requireTimelineAccess,{capture:true});
    $('#seek').addEventListener('input',event => {
      if (requireTimelineAccess(event)) return;
      const window = timelineWindow();
      if (window) seekTo(window.start + Number(event.target.value) / SEEK_STEPS * (window.end - window.start));
      keepControls();
    });
    $('#seek').addEventListener('pointerdown',() => { draggingSeek = true; });
    document.addEventListener('pointerup',() => { draggingSeek = false; renderTime(); });
    $('#seek').addEventListener('pointermove',event => {
      const window = timelineWindow(); if (!window) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const position = Math.max(0,Math.min(1,(event.clientX - rect.left) / rect.width));
      $('#seek-time').textContent = clock(window.start + position * (window.end - window.start));
      $('#seek-time').style.left = `${Math.max(3,Math.min(97,position * 100))}%`; $('#seek-time').hidden = false;
    });
    $('#seek').addEventListener('pointerleave',() => { $('#seek-time').hidden = true; });
    $('#settings-toggle').addEventListener('click',() => togglePanel('settings'));
    $('#captions-toggle').addEventListener('click',() => { if ($('#settings-panel').hidden) togglePanel('settings'); $('#captions-select').focus(); });
    $('#playlist-toggle').addEventListener('click',() => togglePanel('playlist'));
    document.querySelectorAll('[data-close-panel]').forEach(button => button.addEventListener('click',closePanels));
    $('#playlist-search').addEventListener('input',renderQueue);
    $('#next-item').addEventListener('click',() => activate(queueIndex + 1));
    $('#speed-select').addEventListener('change',event => { video.playbackRate = Number(event.target.value); savePreferences(); });
    $('#quality-select').addEventListener('change',event => { if (hls) hls.currentLevel = Number(event.target.value); });
    $('#captions-select').addEventListener('change',event => selectCaption(event.target.value));
    $('#audio-select').addEventListener('change',event => {
      const index = Number(event.target.value);
      if (hls) hls.audioTrack = index;
      else if (video.audioTracks) Array.from(video.audioTracks).forEach((track,i) => { track.enabled = i === index; });
    });
    $('#open-captions').addEventListener('click',() => $('#caption-file').click());
    $('#caption-file').addEventListener('change',event => { const file = event.target.files[0]; if (file) addCaptionFile(file).catch(() => announce('This subtitle file could not be opened.')); event.target.value = ''; });
    $('#autoplay-next').addEventListener('change',savePreferences);
    $('#fullscreen-toggle').addEventListener('click',toggleFullscreen); $('#theater-toggle').addEventListener('click',toggleTheater);
    document.addEventListener('fullscreenchange',() => { setIcon($('#fullscreen-toggle'),document.fullscreenElement ? 'exit-fullscreen' : 'fullscreen'); $('#fullscreen-toggle').setAttribute('aria-label',document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'); keepControls(); });
    $('#pip-toggle').hidden = !(document.pictureInPictureEnabled && video.requestPictureInPicture);
    $('#pip-toggle').addEventListener('click',async () => {
      if (!lastSource || video.readyState < 1) { announce('Open a video before using picture in picture.'); return; }
      try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else await video.requestPictureInPicture(); }
      catch { announce('Picture in picture is not available for this video.'); }
    });
    $('#live-button').addEventListener('click',() => { const window = seekWindow(); if (window) { video.currentTime = Math.max(window.start,window.end - 1); play(); } });
    $('#retry-source').addEventListener('click',() => { if (queueIndex >= 0) activate(queueIndex); else openSources(); });
    $('#shortcuts-toggle').addEventListener('click',() => $('#shortcuts-dialog').showModal());
    frame.addEventListener('pointermove',keepControls); frame.addEventListener('pointerdown',keepControls); frame.addEventListener('focusin',keepControls); frame.addEventListener('focusout',() => setTimeout(keepControls,0));
    document.addEventListener('pointerdown',event => { if (!event.target.closest('.floating-panel,#settings-toggle,#captions-toggle,#playlist-toggle')) closePanels(); });
    document.addEventListener('keydown',event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'Escape') { if (controlsLocked) toggleLock(); closePanels(); keepControls(); return; }
      if (controlsLocked) return;
      if (document.querySelector('dialog[open]') || event.target.closest('input,select,textarea,button,a')) return;
      if (!watchParent && !frame.contains(document.activeElement) && !document.fullscreenElement) return;
      const key = event.key.toLowerCase();
      if ([' ','k'].includes(key)) { event.preventDefault(); togglePlay(); }
      else if (key === 'j') { event.preventDefault(); seekBy(-10); }
      else if (key === 'l') { event.preventDefault(); seekBy(10); }
      else if (key === 'arrowleft') { event.preventDefault(); seekBy(-5); }
      else if (key === 'arrowright') { event.preventDefault(); seekBy(5); }
      else if (key === 'arrowup' || key === 'arrowdown') { event.preventDefault(); video.volume = Math.max(0,Math.min(1,video.volume + (key === 'arrowup' ? .05 : -.05))); video.muted = false; keepControls(); }
      else if (key === 'm') { event.preventDefault(); video.muted = !video.muted; }
      else if (key === 'f') { event.preventDefault(); toggleFullscreen(); }
      else if (key === 't') { event.preventDefault(); toggleTheater(); }
    });
    let dragDepth = 0;
    frame.addEventListener('dragenter',event => { if (![...event.dataTransfer.types].includes('Files')) return; event.preventDefault(); dragDepth++; $('#drop-overlay').hidden = false; });
    frame.addEventListener('dragover',event => { if ([...event.dataTransfer.types].includes('Files')) event.preventDefault(); });
    frame.addEventListener('dragleave',() => { dragDepth = Math.max(0,dragDepth - 1); if (!dragDepth) $('#drop-overlay').hidden = true; });
    frame.addEventListener('drop',event => { event.preventDefault(); dragDepth = 0; $('#drop-overlay').hidden = true; openFiles(event.dataTransfer.files); });
  }
  function setupMediaEvents() {
    video.addEventListener('play',() => { if (lockerDialog) video.pause(); });
    video.addEventListener('playing',startLockerPreview);
    ['pause','waiting','seeking','ended','error','emptied'].forEach(name => video.addEventListener(name,pauseLockerPreview));
    video.addEventListener('seeked',startLockerPreview);
    video.addEventListener('timeupdate',() => {
      if (lastSource?.studioOpening && video.currentTime >= lockerDelaySeconds) showPlaybackLocker();
    });
    ['timeupdate','durationchange','progress','loadedmetadata'].forEach(name => video.addEventListener(name,renderTime));
    ['play','pause','ended'].forEach(name => video.addEventListener(name,updatePlayUI));
    ['pause','waiting','seeking','ended'].forEach(name => video.addEventListener(name,pausePreviewClock));
    ['loadedmetadata','durationchange'].forEach(name => video.addEventListener(name,configurePreviewTimeline));
    video.addEventListener('playing',startPreviewClock);
    video.addEventListener('seeked',() => { if (video.readyState >= 3) startPreviewClock(); renderTime(); });
    video.addEventListener('playing',() => { busy(false); clearError(); setState('playing'); $('#big-play').hidden = true; keepControls(); });
    video.addEventListener('waiting',() => { if (lastSource && !video.paused) busy(true); });
    video.addEventListener('canplay',() => {
      busy(false); refreshTracks();
      tryAutoplay();
    });
    video.addEventListener('loadedmetadata',() => { video.playbackRate = preferences.speed; refreshTracks(); updateStreamInfo(); });
    video.addEventListener('resize',updateStreamInfo);
    video.addEventListener('volumechange',() => { updateVolume(); savePreferences(); });
    video.addEventListener('ratechange',() => {
      if (lastSource?.studioOpening) { pauseLockerPreview(); startLockerPreview(); }
      pausePreviewClock();
      if (video.readyState >= 3) startPreviewClock();
      $('#speed-select').value = String(video.playbackRate); savePreferences();
    });
    video.addEventListener('ended',() => {
      busy(false);
      if (lastSource?.studioOpening) {
        if (validTitle && !lockerUnlocked) showPlaybackLocker();
        else if (queueIndex < queue.length - 1) activate(queueIndex + 1);
        return;
      }
      if (previewClock) {
        if (!previewFinished && playbackPosition() < catalogueRuntime) { video.currentTime = 0; play(); }
        else finishPreviewClock();
        return;
      }
      if ($('#autoplay-next').checked && queueIndex < queue.length - 1) activate(queueIndex + 1);
    });
    video.addEventListener('error',() => {
      if (mediaResetting || !lastSource || hls) return;
      if (lastSource.studioOpening) {
        if (lastSource.protectedOpening && !lastSource.openingRetried) {
          queue[queueIndex] = {...lastSource,openingRetried:true};
          activate(queueIndex);
        } else if (!lastSource.defaultOpening) {
          queue[queueIndex] = chooseStudioOpening(null);
          activate(queueIndex);
        } else if (queueIndex < queue.length - 1) {
          announce('The opening could not load. Continuing to the video.');
          activate(queueIndex + 1);
        } else showError('The studio opening could not be loaded.');
        return;
      }
      const message = video.error?.code === 4 ? 'This video format or codec is not supported by your browser. Choose a compatible MP4 video or HLS stream.' : video.error?.code === 2 ? 'The video connection was interrupted. Check your connection and try again.' : 'This video could not be decoded. Try another source.';
      showError(message);
    });
    video.addEventListener('contextmenu', event => {
      if (lastSource?.protectedOpening) event.preventDefault();
    });
    video.textTracks.addEventListener('addtrack',refreshTracks);
    if (video.audioTracks?.addEventListener) video.audioTracks.addEventListener('addtrack',refreshTracks);
  }
  async function loadRuntime() {
    if (!validTitle) return;
    if (titleType === 'series' && !validEpisode) {
      catalogueRuntimeState = 'unavailable'; catalogueRuntimeSettled = true; renderTime(); return;
    }
    const query = new URLSearchParams({type:titleType,id:titleId});
    if (validEpisode) { query.set('season',params.get('season')); query.set('episode',params.get('episode')); }
    const timeout = setTimeout(() => runtimeController.abort(),45000);
    try {
      const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL(`/api/runtime?${query}`) : `/api/runtime?${query}`,{signal:runtimeController.signal,credentials:'same-origin',headers:{Accept:'application/json'}});
      if (!response.ok) throw new Error('Runtime could not be loaded');
      const data = await response.json();
      if (disposed) return;
      if (String(data.id) !== titleId || data.type !== titleType || (validEpisode && (Number(data.season) !== Number(params.get('season')) || Number(data.episode) !== Number(params.get('episode'))))) throw new Error('Runtime title mismatch');
      const runtime = runtimeSeconds(data.runtime);
      const isEstimated = runtime > 0 && data.runtimeState === 'estimated';
      const exactFallback = titleType === 'movie' && movieRuntimeFallback > 0 ? movieRuntimeFallback : catalogueRuntimeState === 'known' ? catalogueRuntime : 0;
      // An exact result always wins, regardless of which metadata request finishes first.
      if (runtime > 0 && !isEstimated && (!catalogueRuntimeOverride || data.runtimeOverride === true)) {
        catalogueRuntimeOverride = data.runtimeOverride === true;
        catalogueRuntime = runtime; catalogueRuntimeState = 'known'; catalogueRuntimeEstimate = null;
      } else if (exactFallback > 0) {
        catalogueRuntime = exactFallback; catalogueRuntimeState = 'known'; catalogueRuntimeEstimate = null;
      } else {
        catalogueRuntime = runtime;
        catalogueRuntimeState = isEstimated ? 'estimated' : data.runtimeState === 'unannounced' ? 'unannounced' : 'unavailable';
        catalogueRuntimeEstimate = isEstimated ? normalizeRuntimeEstimate(data.runtimeEstimate) : null;
      }
      catalogueReleaseState = ['released','upcoming'].includes(data.releaseState) ? data.releaseState : 'unknown';
    } catch {
      if (disposed) return;
      if (titleType === 'movie' && movieRuntimeFallback > 0) {
        catalogueRuntime = movieRuntimeFallback; catalogueRuntimeState = 'known'; catalogueRuntimeEstimate = null;
      } else if (!(catalogueRuntime > 0 && ['known','estimated'].includes(catalogueRuntimeState))) {
        catalogueRuntime = 0; catalogueRuntimeState = 'error'; catalogueRuntimeEstimate = null;
      }
    } finally {
      clearTimeout(timeout);
      catalogueRuntimeSettled = true;
      if (!disposed) configurePreviewTimeline();
    }
  }
  function episodePage(season,episode,from) {
    const query = new URLSearchParams({
      type: 'series',
      id: titleId,
      season: String(season),
      episode: String(episode),
      title: catalogueTitle,
      action: 'play',
      from,
    });
    if (demoMode) query.set('demo','1');
    return `/player.html?${query}`;
  }

  async function loadEpisodes(season,from) {
    const status = $('#player-episode-status');
    const list = $('#player-episode-list');
    const retry = $('#player-episode-retry');
    episodeController?.abort();
    const request = new AbortController();
    episodeController = request;
    const timeout = setTimeout(() => request.abort(),12000);
    list.replaceChildren();
    list.setAttribute('aria-busy','true');
    status.textContent = 'Loading episodes…';
    retry.hidden = true;
    try {
      const query = new URLSearchParams({id:titleId,season:String(season)});
      const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL(`/api/season?${query}`) : `/api/season?${query}`, {
        signal:request.signal,credentials:'same-origin',headers:{Accept:'application/json'},
      });
      if (!response.ok) throw new Error('Episode request failed');
      const data = await response.json();
      if (disposed || episodeController !== request) return;
      if (String(data.id) !== titleId || data.season !== season || !Array.isArray(data.episodes)) {
        throw new Error('Episode list mismatch');
      }

      const cards = document.createDocumentFragment();
      for (const episode of data.episodes) {
        if (!Number.isInteger(episode?.number) || episode.number < 1 || episode.number > 999999) continue;
        const number = episode.number;
        const card = node('li');
        const link = node('a','queue-item');
        link.href = episodePage(season,number,from);
        const current = validEpisode && season === Number(params.get('season')) && number === Number(params.get('episode'));
        if (current) link.setAttribute('aria-current','page');
        const artwork = node('span','cinema-player-episode-art');
        artwork.append(icon('play'));
        const still = imageURL(episode.still);
        if (still) {
          const image = node('img');
          image.alt = '';
          image.loading = 'lazy';
          image.addEventListener('error',() => image.remove(),{once:true});
          image.src = still;
          artwork.prepend(image);
        }
        const minutes = Math.round(Number(episode.runtime));
        const facts = [`Episode ${number}`,Number.isFinite(minutes) && minutes > 0 ? `${minutes} min` : ''];
        const caption = node('span','queue-copy');
        const name = node('strong','',text(episode.name) || `Episode ${number}`);
        name.dir = 'auto';
        name.translate = false;
        caption.append(name,node('small','',facts.filter(Boolean).join(' · ')));
        link.append(artwork,caption);
        card.append(link);
        cards.append(card);
      }
      status.textContent = cards.childElementCount ? '' : 'No episodes are listed for this season.';
      list.replaceChildren(cards);
    } catch {
      if (!disposed && episodeController === request) {
        status.textContent = 'Episodes could not be loaded.';
        retry.hidden = false;
      }
    } finally {
      clearTimeout(timeout);
      if (episodeController === request) list.removeAttribute('aria-busy');
    }
  }

  function mountEpisodes(data,from) {
    if (watchParent || titleType !== 'series') return;
    const seasons = Array.isArray(data.seasonList)
      ? data.seasonList.filter(season => Number.isInteger(season?.number) && season.number >= 0 && season.number <= 10000) : [];
    const section = $('#episode-panel');
    section.hidden = false;
    if (!seasons.length) {
      $('#player-episode-status').textContent = 'No seasons are listed for this series.';
      return;
    }
    const select = $('#player-season');
    const requestedSeason = params.get('season');
    const selectedSeason = requestedSeason === null ? null : Number(requestedSeason);
    const initial = seasons.find(season => season.number === selectedSeason)
      || seasons.find(season => season.number === data.defaultSeason) || seasons[0];
    for (const season of seasons) {
      const label = text(season.name) || (season.number === 0 ? 'Specials' : `Season ${season.number}`);
      select.add(new Option(label,String(season.number)));
    }
    select.value = String(initial.number);
    select.hidden = false;
    const refresh = () => { void loadEpisodes(Number(select.value),from); };
    select.addEventListener('change',refresh);
    $('#player-episode-retry').addEventListener('click',refresh);
    refresh();
  }

  async function loadCatalogue() {
    let catalogueTimeout;
    const browsePaths = new Set([
      '/', '/index.html', '/platform.html', '/browse.html', '/search.html', '/services.html',
      '/dist/index.html', '/dist/platform.html', '/dist/browse.html', '/dist/search.html', '/dist/services.html',
    ]);
    let from = '/index.html';
    try { const url = new URL(params.get('from') || '/index.html',location.origin); if (url.origin === location.origin && browsePaths.has(url.pathname)) from = `${url.pathname}${url.search}${url.hash}`; } catch { /* Use the catalog home. */ }
    const back = new URLSearchParams({type:titleType || '',id:titleId,from});
    if (validEpisode) { back.set('season',params.get('season')); back.set('episode',params.get('episode')); }
    const backLink = $('#back-to-title');
    backLink.href = validTitle ? `/watch.html?${back}` : from;
    if (!validTitle) {
      backLink.setAttribute('aria-label', 'Back to discovery');
      backLink.querySelector('span').textContent = 'Back to discovery';
      return;
    }
    try {
      catalogueTimeout = setTimeout(() => catalogueController.abort(),12000);
      const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL(`/api/title?${new URLSearchParams({type:titleType,id:titleId})}`) : `/api/title?${new URLSearchParams({type:titleType,id:titleId})}`,{signal:catalogueController.signal,credentials:'same-origin',headers:{Accept:'application/json'}});
      if (!response.ok) return;
      const data = await response.json();
      if (disposed || String(data.id) !== titleId || data.type !== titleType) return;
      studioOpening = chooseStudioOpening(data.introBrand);
      catalogueTitle = text(data.name);
      cataloguePoster = imageURL(data.poster);
      catalogueBackdrop = imageURL(data.backdrop);
      const artwork = catalogueBackdrop || cataloguePoster;
      if (artwork) { document.documentElement.style.setProperty('--player-art',`url("${artwork}")`); video.poster = artwork; }
      document.title = `${catalogueTitle} · Player — Flix4day`;
      mountEpisodes(data,from);
      $('#stage-title').textContent = catalogueTitle;
      catalogueYear = text(data.year,16); updateStageKicker();
      if (titleType === 'movie') {
        movieRuntimeFallback = runtimeSeconds(data.runtime);
        if (movieRuntimeFallback > 0 && (data.runtimeOverride === true || catalogueRuntimeState !== 'known' || catalogueRuntime <= 0)) {
          catalogueRuntimeOverride = data.runtimeOverride === true;
          catalogueRuntime = movieRuntimeFallback; catalogueRuntimeState = 'known'; catalogueRuntimeEstimate = null;
        }
      }
    } catch { /* Media playback does not require catalog metadata. */ }
    finally {
      clearTimeout(catalogueTimeout);
      if (!disposed) configurePreviewTimeline();
    }
  }
  function configuredTitle(config) {
    const legacyKey = validEpisode ? `series:${titleId}:s${Number(params.get('season'))}:e${Number(params.get('episode'))}` : `${titleType}:${titleId}`;
    if (titleType === 'movie') return config.movies?.[titleId] ?? config.titles?.[legacyKey];
    const show = config.series?.[titleId];
    if (show?.enabled === false) return null;
    if (validEpisode) {
      const season = show?.seasons?.[String(Number(params.get('season')))];
      if (season?.enabled === false) return null;
      return season?.episodes?.[String(Number(params.get('episode')))] ?? config.titles?.[legacyKey];
    }
    return config.titles?.[legacyKey];
  }
  async function loadConfiguredSources() {
    const panelSettings = await panelSettingsReady;
    if (disposed || lastSource || openingId > 0) return;
    if (params.has('src')) { openURL(params.get('src'),params.get('format') || 'auto'); return; }
    let demoFallback = demoMode;
    // Direct URL override for a media item configured by this site's administrator.
    const pin = Array.isArray(panelSettings?.pins)
      ? panelSettings.pins.find(item => item.type === titleType && String(item.id) === titleId) : null;
    const custom = typeof pin?.videoUrl === 'string' ? pin.videoUrl : '';
    if (custom && sourceURL(custom)) { await openURL(custom,formatFor(custom)); return; }
    if (validTitle) {
      try {
        const response = await fetch('./player-sources.json',{credentials:'same-origin',cache:'no-cache'});
        if (response.ok) {
          const config = await response.json();
          if (disposed || lastSource || openingId > 0) return;
          if (!config || typeof config !== 'object' || Array.isArray(config) || ![1,2].includes(config.version)) {
            showError('Check player-sources.json: the source file must use version 1 or 2.'); return;
          }
          if (typeof config.playback?.demoWhenMissing === 'boolean') demoFallback = config.playback.demoWhenMissing;
          const entry = configuredTitle(config);
          if (entry?.enabled !== false && Array.isArray(entry?.sources)) {
            const sources = entry.sources.filter(source => source && typeof source === 'object' && source.enabled !== false && sourceURL(source.url)).map(source => ({
              url:sourceURL(source.url),format:formatFor(source.url,source.format || source.type),
              label:text(source.name || source.label) || filename(source.url),sample:Boolean(source.preview ?? entry.preview),
            }));
            const subtitles = Array.isArray(entry.subtitles) ? entry.subtitles.filter(subtitle => subtitle && sourceURL(subtitle.url)) : [];
            if (sources.length === 1 && sources[0].format === 'playlist') {
              await openURL(sources[0].url,'playlist',{subtitles,sample:sources[0].sample}); return;
            }
            if (sources.length) { setQueue(sources,new Set(),subtitles); return; }
          }
        }
      } catch (error) {
        if (error instanceof SyntaxError) { showError('Could not read player-sources.json. Fix its JSON syntax and rebuild the site.'); return; }
        // A missing source file still allows manual sources and the optional demo.
      }
    }
    if (!disposed && !lastSource && openingId === 0) {
      if (demoFallback) openURL('./media/player-demo.mp4','mp4',{label:'Demo MP4 · Sintel sample',sample:true});
      else if (validTitle) setQueue([{...studioOpening}]);
    }
  }
  setupActions(); setupMediaEvents(); syncTimelineAccess();
  if (watchParent) {
    video.preload = 'none';
    window.olloflixEmbeddedPlayer = {
      start(onClose) {
        if (!embeddedReady || disposed || !lastSource || closeEmbeddedPlayer || typeof onClose !== 'function') return false;
        closeEmbeddedPlayer = onClose;
        // Call the video on the same stack as the parent Play click.
        tryAutoplay();
        return true;
      }
    };
    $('#back-to-title').addEventListener('click',event => {
      if (!closeEmbeddedPlayer || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      closeEmbeddedPlayer();
    });
  }
  video.controls = false; video.volume = preferences.volume; video.muted = preferences.muted; video.playbackRate = preferences.speed;
  $('#speed-select').value = String(preferences.speed); $('#autoplay-next').checked = preferences.autoplayNext;
  updateVolume(); renderQueue(); renderTime();
  $('#stage-title').textContent = text(params.get('title')) || 'Flix4day';
  $('#stage-kicker').textContent = validEpisode ? `S${Number(params.get('season'))} · E${Number(params.get('episode'))}` : demoMode ? 'Sample preview' : 'FLIX4DAY PLAYER';
  async function startTitlePlayback() {
    if (validTitle) busy(true);
    await loadCatalogue();
    if (disposed || lastSource || openingId > 0) return;
    await loadConfiguredSources();
    if (!lastSource) busy(false);
  }
  loadRuntime();
  startTitlePlayback();
  window.addEventListener('pagehide',() => {
    disposed = true; opening?.abort(); catalogueController.abort(); runtimeController.abort(); episodeController?.abort(); pauseLockerPreview(); pausePreviewClock();
    clearTimeout(idleTimer); clearTimeout(loadingTimer); clearTimeout(feedbackTimer);
    video.pause(); hls?.destroy(); hls = null;
    ownedQueueURLs.forEach(url => URL.revokeObjectURL(url)); captionURLs.forEach(url => URL.revokeObjectURL(url));
  });
  window.addEventListener('pageshow',event => { if (event.persisted) location.reload(); });
})();
