/* Flix4day Locker v2 — up to 3 real offers, official AdBlueMedia JSONP fallback,
   visitor/movie s1+s2 attribution, signed postback-based redirect. */
(() => {
  'use strict';
  const MAX_VISIBLE_OFFERS = 3;
  const $ = (q) => document.querySelector(q);
  const qs = new URLSearchParams(location.search);
  const type = qs.get('type') || '';
  const id = qs.get('id') || '';
  const valid = (type === 'movie' || type === 'series') && /^[1-9]\d{0,11}$/.test(id);
  const season = qs.get('season') || '';
  const episode = qs.get('episode') || '';
  const hasEpisode = type === 'series' && /^\d{1,5}$/.test(season) && Number(season) <= 10000 && /^[1-9]\d{0,5}$/.test(episode) && Number(episode) <= 100000;
  const isEmbedded = qs.get('embedded') === 'player' && parent !== window && qs.get('parentOrigin') === location.origin && /^[A-Za-z0-9_-]{16,128}$/.test(qs.get('nonce') || '');
  const nonce = isEmbedded ? qs.get('nonce') : Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
  const browsePages = new Set(['/','/index.html','/browse.html','/platform.html','/services.html','/dist/index.html','/dist/browse.html','/dist/platform.html']);
  let closed = false;
  let confirmed = false;
  let verifying = false;
  let pollActive = false;
  let startedPolling = false;
  let pollingTimer = 0;
  let loading = false;
  let offered = false;
  let completionCheck = null;
  const abort = new AbortController();

  function backPath(raw) {
    try {
      const u = new URL(raw || '/index.html', location.origin);
      if (u.origin === location.origin && !u.username && !u.password && browsePages.has(u.pathname))
        return u.pathname + u.search + u.hash;
    } catch (_) {}
    return '/index.html';
  }
  const sourcePage = backPath(qs.get('from'));
  const watchQs = new URLSearchParams({type, id, from: sourcePage});
  if (hasEpisode) { watchQs.set('season', String(+season)); watchQs.set('episode', String(+episode)); }
  const backUrl = valid ? '/watch.html?' + watchQs.toString() : sourcePage;
  $('#locker-back').href = backUrl;

  function message(text) { window.cinelyaLocalLocker?.setMessage(text); }
  function setError(text) {
    if (closed) return;
    $('#my-locker').hidden = true;
    $('#locker-status').hidden = false;
    $('#locker-message').textContent = text;
    $('#locker-retry').hidden = !valid;
    $('#locker-back').hidden = false;
  }
  function setLoading(text) {
    $('#my-locker').hidden = true;
    $('#locker-status').hidden = false;
    $('#locker-message').textContent = text;
    $('#locker-retry').hidden = true;
    $('#locker-back').hidden = false;
  }
  function clean(s,n=160) { return String(s ?? '').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n); }
  function safePoster(value) {
    try { const u=new URL(value); return u.protocol==='https:' && u.hostname==='image.tmdb.org' ? u.href : ''; } catch (_) { return ''; }
  }
  function toPlayer(eventType, extra={}) {
    if (!isEmbedded || closed) return false;
    parent.postMessage({type:eventType,titleType:type,titleId:id,nonce,
      ...(hasEpisode ? {season:Number(season),episode:Number(episode)} : {}), ...extra},location.origin);
    return true;
  }
  window.cinelyaLockerOnAction = action => {
    if (action === 'cinelya:locker-close') {
      if (!toPlayer('cinelya:player-locker-close')) location.assign(backUrl);
    }
  };
  function applyTitle(data) {
    const title = clean(data?.name ?? data?.title, 180);
    if (!title) return;
    const artwork = {title,poster:safePoster(data?.poster),backdrop:safePoster(data?.backdrop)};
    window.cinelyaLocalLocker?.setTitle({...artwork,backgroundScene:true});
    window.cinelyaLockerBackground?.update({...data,...artwork});
    document.title=title+' · Offers — Flix4day';
  }
  async function loadTitle() {
    try {
      const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL('/api/title?' + new URLSearchParams({type,id})) : '/api/title?' + new URLSearchParams({type,id}), {credentials:'same-origin',signal:abort.signal});
      if (!response.ok) return;
      const data = await response.json();
      if (String(data.id)===id && data.type===type) applyTitle(data);
    } catch (_) { /* The locker can work even when TMDB is unavailable. */ }
  }

  function filterOffers(items) {
    const raw = Array.isArray(items) ? items : (items && Array.isArray(items.offers) ? items.offers : []);
    const offers=[];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const href=String(item.url||'');
      try {
        const u=new URL(href);
        if (u.protocol!=='https:' || u.username || u.password) continue;
      } catch (_) { continue; }
      const name=clean(item.name||item.anchor||item.title, 140);
      if (!name) continue;
      offers.push({url:href,name,detail:clean(item.detail||item.conversion||item.description||'Read the requirements before continuing',220)});
      if (offers.length >= MAX_VISIBLE_OFFERS) break;
    }
    return offers;
  }
  function startPolling() {
    if (startedPolling || closed) return;
    startedPolling=true;
    // Actual conversions are ONLY accepted through a signed first-party postback.
    pollingTimer=setInterval(checkStatus, 7000);
    window.addEventListener('focus',checkStatus,{signal:abort.signal});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden) checkStatus();},{signal:abort.signal});
    checkStatus();
  }
  function render(items) {
    if (closed) return;
    const list=$('#my-locker-body-offers-list');
    list.replaceChildren();
    const offers=filterOffers(items);
    if (!offers.length) {
      const p=document.createElement('p'); p.className='cl-api-error';
      p.textContent='No advertiser offers are available for this country or device right now.';
      const retry=document.createElement('button'); retry.type='button'; retry.className='cl-empty-retry'; retry.textContent='Check again';
      retry.addEventListener('click',loadOffers,{signal:abort.signal});
      p.append(document.createElement('br'),retry); list.append(p);
    }
    for (const offer of offers) {
      const link=document.createElement('a');
      link.href=offer.url; link.target='_blank'; link.rel='noopener noreferrer'; link.referrerPolicy='no-referrer';
      link.title=offer.detail;
      const name=document.createElement('span'); name.textContent=offer.name; link.append(name);
      link.addEventListener('click',()=>{offered=true; message('Offer opened. Waiting for confirmed advertiser completion.'); startPolling();},{signal:abort.signal});
      list.append(link);
    }
    $('#locker-status').hidden=true;
    $('#my-locker').hidden=false;
    startPolling();
  }
  function jsonpOffers(baseUrl) {
    return new Promise((resolve, reject) => {
      let url;
      try {
        url=new URL(baseUrl);
        // Use ONLY the network endpoint named in the current AdBlueMedia dashboard.
        if (url.protocol!=='https:' || url.hostname!=='dtvpp42hfuyb2.cloudfront.net' || url.pathname!=='/public/offers/feed.php') throw Error('Invalid provider endpoint');
      } catch (_) { reject(Error('Offer API configuration mismatch.')); return; }
      const cb='olloOffers_'+Array.from(crypto.getRandomValues(new Uint8Array(9)),v=>v.toString(16).padStart(2,'0')).join('');
      url.searchParams.set('callback',cb);
      const script=document.createElement('script');
      script.async=true; script.referrerPolicy='no-referrer';
      let timer=0, done=false;
      const finish=(err,offers) => {
        if (done) return; done=true;
        clearTimeout(timer); script.remove();
        try {delete window[cb];}catch(_){window[cb]=undefined;}
        if (err) reject(err); else resolve(offers);
      };
      window[cb]=data=>{
        if (Array.isArray(data) || (data && Array.isArray(data.offers))) finish(null,data);
        else finish(Error('Advertiser response was not a list of offers.'));
      };
      script.onerror=()=>finish(Error('Could not connect to the advertiser network from this browser.'));
      timer=setTimeout(()=>finish(Error('Those options took too long to load. Please try again.')),12000);
      script.src=url.href;
      document.head.append(script);
    });
  }
  async function loadOffers() {
    if (!valid || loading || closed) return;
    loading=true; setLoading('Loading your options...');
    const source=new URL(sourcePage,location.origin).searchParams;
    const payload={type,id,nonce,source:clean(qs.get('utm_source')||source.get('utm_source')||'direct',75),
      ...(hasEpisode?{season:Number(season),episode:Number(episode)}:{})};
    try {
      const response=await fetch('./offers.php?action=list',{method:'POST',credentials:'same-origin',cache:'no-store',signal:abort.signal,
        headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)});
      const result=await response.json();
      if (!response.ok) throw Error('Offer API: ' + clean(result.error||'Server error',220) + (result.error_code?' ['+clean(result.error_code,45)+']':''));
      if (result.mode==='server') render(result.offers);
      else if (result.mode==='browser_jsonp' && typeof result.jsonpUrl==='string') {
        setLoading('Loading your options...…');
        const offers=await jsonpOffers(result.jsonpUrl);
        render(offers);
      } else throw Error('Invalid response from Flix4day offers service.');
    } catch (err) {
      if (!closed && err?.name!=='AbortError') setError((err instanceof SyntaxError?'Offers PHP endpoint did not return JSON. Check server logs.':String(err?.message||'Offers are temporarily unavailable.')));
    } finally {loading=false;}
  }
  async function checkStatus() {
    if (closed || confirmed || pollActive) return;
    pollActive=true;
    try {
      const r=await fetch('./offers.php?action=status&nonce='+encodeURIComponent(nonce),{credentials:'same-origin',cache:'no-store',signal:abort.signal});
      if (!r.ok) return;
      const status=await r.json();
      if (status.completed!==true || typeof status.proof!=='string' || confirmed) return;
      confirmed=true;
      window.cinelyaLocalLocker?.setVerified();
      if (toPlayer('cinelya:player-locker-complete',{proof:status.proof})) {
        verifying=true;
      } else {
        const v=await fetch('./verify-locker.php',{method:'POST',credentials:'same-origin',cache:'no-store',signal:abort.signal,
          headers:{'Content-Type':'application/json','Accept':'application/json'},
          body:JSON.stringify({type,id,nonce,proof:status.proof,...(hasEpisode?{season:Number(season),episode:Number(episode)}:{})})});
        const result=v.ok?await v.json():{};
        if (result.verified!==true || result.nonce!==nonce) throw Error('Confirmation pending');
        message(`Offer confirmed. Opening your ${type === 'series' ? 'series' : 'movie'}…`);
        location.replace('https://olloflix.live/');
      }
      clearInterval(pollingTimer);
    } catch (_) {
      if (!isEmbedded) { confirmed=false; message('Checking completion with the advertiser…'); }
    } finally {pollActive=false;}
  }
  window.addEventListener('message',event=>{
    if (!isEmbedded || event.origin!==location.origin || event.source!==parent || event.data?.nonce!==nonce) return;
    if (event.data.type==='cinelya:player-locker-verification-failed' && verifying) {
      verifying=false; confirmed=false; window.cinelyaLocalLocker?.setUnverified();
      message('Still waiting for confirmed completion…');
      startedPolling=false;startPolling();
    }
  },{signal:abort.signal});
  $('#locker-retry').addEventListener('click',loadOffers,{signal:abort.signal});
  $('#locker-back').addEventListener('click',event=>{if(isEmbedded){event.preventDefault();toPlayer('cinelya:player-locker-close');}},{signal:abort.signal});
  window.addEventListener('pagehide',()=>{closed=true;abort.abort();clearInterval(pollingTimer);},{once:true});
  if (valid) {
    const initialArtwork={name:qs.get('title'),poster:qs.get('poster'),backdrop:qs.get('backdrop')};
    applyTitle(initialArtwork);
    // Theme initialization can run at DOMContentLoaded after this defer script.
    document.addEventListener('DOMContentLoaded',()=>applyTitle(initialArtwork),{once:true});
    loadOffers(); loadTitle();
  } else setError('Choose a movie or series before opening this locker.');
})();
