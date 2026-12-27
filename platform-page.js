(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const params = new URLSearchParams(location.search);
  const slug = (params.get('platform') || '').trim().slice(0,90);
  let region = params.get('scope') === 'country' && /^[A-Z]{2}$/.test(params.get('region') || '') ? params.get('region') : 'GLOBAL';
  let type = params.get('collection') === 'series' ? 'series' : 'movie';
  const year = String(new Date().getFullYear());
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const profiles = {trending:{sort:'popular'},top:{sort:'popular'},new:{sort:'newest'},best:{sort:'rating'},year:{sort:'popular',year},hidden:{sort:'hidden'}};
  const keys = Object.keys(profiles);
  const cache = new Map();
  const controllers = new Set();
  const known = new Map();
  const rowRequests = new Map();
  const visibleRows = new Set(['trending','top']);
  const counts = {movie:null,series:null};
  const savedKey = '42night-my-list-v2';
  const saved = new Map();
  let platform = null;
  let generation = 0;
  let heroItems = [];
  let heroIndex = 0;
  let heroItem = null;
  let heroTimer = 0;
  let heroSequence = 0;
  let heroReady = false;
  let hoveredHero = false;
  let focusedHero = false;
  const initialView = Object.hasOwn(profiles,params.get('view')) ? params.get('view') : '';
  let collectionKey = 'trending';
  let collectionPage = 0;
  let collectionPages = 0;
  let collectionValues = [];
  let collectionLoading = false;
  let collectionToken = 0;
  let collectionSearchTimer = 0;
  let collectionContext = null;
  const dialog = $('#platform-catalog');
  const search = $('#platform-catalog-search');
  const identity = item => `${item.type}:${item.id}`;
  const node = (tag,className,text) => { const value = document.createElement(tag); if (className) value.className = className; if (text !== undefined) value.textContent = text; return value; };
  const icon = name => { const value = node('i',`fa-solid fa-${name}`); value.setAttribute('aria-hidden','true'); return value; };
  const imageURL = value => typeof value === 'string' && value.startsWith('https://image.tmdb.org/') ? value : '';
  const cleanName = value => String(value || '').replace(/[\u0000-\u001f\u007f]/g,'').slice(0,180);

  function readSaved() {
    saved.clear();
    try {
      const values = JSON.parse(localStorage.getItem(savedKey) || '[]');
      if (Array.isArray(values)) values.forEach(item => { if (item?.id && ['movie','series'].includes(item.type)) saved.set(identity(item),item); });
    } catch { /* Keep this visit usable when storage is unavailable. */ }
  }
  readSaved();
  async function api(url) {
    const controller = new AbortController();
    controllers.add(controller);
    const timeout = setTimeout(() => controller.abort(),28000);
    try {
      const finalUrl = window.olloflixLocalizedURL ? window.olloflixLocalizedURL(url) : url;
      const response = await fetch(finalUrl,{signal:controller.signal,credentials:'same-origin',headers:{Accept:'application/json'}});
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.error) throw new Error(data.error || 'This collection could not be loaded.');
      return data;
    } finally { clearTimeout(timeout); controllers.delete(controller); }
  }
  function catalogFor(key, mediaType = type, country = region, page = 1, query = '') {
    const queryParams = new URLSearchParams({platform:slug,region:country,tab:mediaType,page:String(page),...profiles[key]});
    if (query.trim()) queryParams.set('query',query.trim().slice(0,160));
    const url = `/api/catalog?${queryParams}`;
    if (!cache.has(url)) cache.set(url,api(url).catch(error => { cache.delete(url); throw error; }));
    return cache.get(url);
  }
  function browseURL(key = 'trending') {
    const profile = profiles[key] || profiles.trending;
    const query = new URLSearchParams({type,sort:profile.sort,platform:slug,region,scope:region === 'GLOBAL' ? 'global' : 'country',section:`platform-${key}`});
    if (profile.year) query.set('year',profile.year);
    return `/browse.html?${query}`;
  }
  function currentFrom() { return `${location.pathname}${location.search}`; }
  function watchURL(item) { return `/watch.html?${new URLSearchParams({type:item.type,id:String(item.id),from:currentFrom()})}`; }
  function playURL(item) {
    const query = new URLSearchParams({type:item.type,id:String(item.id),from:currentFrom(),action:'play',demo:'1',title:cleanName(item.name)});
    for (const key of ['poster','backdrop']) if (imageURL(item[key])) query.set(key,item[key]);
    return `/player.html?${query}`;
  }
  function syncURL() {
    const url = new URL(location.href);
    url.searchParams.set('region',region);
    url.searchParams.set('scope',region === 'GLOBAL' ? 'global' : 'country');
    url.searchParams.set('collection',type);
    url.searchParams.delete('view');
    history.replaceState(null,'',`${url.pathname}${url.search}${url.hash}`);
    $('#platform-directory-back').href = `/services.html?${new URLSearchParams({type,region})}`;
  }
  function countryName() { if (region === 'GLOBAL') return 'Global'; try { return new Intl.DisplayNames(['en'],{type:'region'}).of(region) || region; } catch { return region; } }
  function brandGlow(name) {
    const value = `${slug} ${name}`.toLowerCase();
    if (value.includes('netflix')) return '229 9 20';
    if (value.includes('prime') || value.includes('amazon')) return '0 168 225';
    if (value.includes('hulu')) return '28 231 131';
    if (value.includes('crunchy')) return '244 117 33';
    if (value.includes('disney')) return '25 132 240';
    if (value.includes('max') || value.includes('mubi')) return '112 85 240';
    if (value.includes('paramount')) return '0 99 255';
    return '235 235 235';
  }
  function titleFor(key) {
    const name = platform?.name || 'this service';
    return {trending:`Trending on ${name}`,top:`Top 10 on ${name}`,new:`New on ${name}`,best:`Best of ${name}`,year:`${year} releases`,hidden:'Hidden gems'}[key];
  }
  function syncHeadings() {
    keys.forEach(key => {
      $(`#platform-${key}-heading`).textContent = titleFor(key);
      const link = $(`[data-platform-browse="${key}"]`);
      link.href = browseURL(key);
    });
    const market = platform?.catalogRegions?.[type];
    $('#platform-trending-kicker').textContent = region === 'GLOBAL' ? `GLOBAL BROWSING${market ? ` · ${market} CATALOG` : ''}` : `POPULAR IN ${countryName().toUpperCase()}`;
    document.querySelectorAll('[data-platform-type]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.platformType === type)));
  }
  function updateCounts() {
    const values = [];
    if (counts.movie !== null) values.push(`${counts.movie} popular movies`);
    if (counts.series !== null) values.push(`${counts.series} popular shows`);
    const market = region === 'GLOBAL' ? platform?.catalogRegions?.[type] : '';
    if (market && values.length) values.push(`${market} catalog`);
    $('#platform-service-count').textContent = values.join(' · ') || 'Finding movies and TV shows';
  }
  function syncSaved() {
    document.querySelectorAll('[data-platform-save]').forEach(button => {
      const isSaved = saved.has(button.dataset.platformSave);
      const item = known.get(button.dataset.platformSave) || saved.get(button.dataset.platformSave);
      button.setAttribute('aria-pressed',String(isSaved));
      button.setAttribute('aria-label',`${isSaved ? 'Remove' : 'Add'} ${cleanName(item?.name || 'title')} ${isSaved ? 'from' : 'to'} My List`);
      button.replaceChildren(icon(isSaved ? 'check' : button.id === 'platform-feature-save' ? 'bookmark' : 'plus'));
    });
  }
  function toggleSaved(button) {
    const key = button.dataset.platformSave;
    const item = known.get(key);
    if (saved.has(key)) saved.delete(key);
    else if (item) saved.set(key,item);
    else return;
    try { localStorage.setItem(savedKey,JSON.stringify([...saved.values()])); } catch { /* In-memory bookmarks remain usable. */ }
    syncSaved();
  }
  function cardFor(item, index, ranked = false) {
    known.set(identity(item),item);
    const card = node('article','platform-film-card');
    if (ranked) { const rank = node('span','platform-film-rank',String(index + 1)); rank.setAttribute('aria-hidden','true'); card.append(rank); }
    const art = node('div','platform-film-art');
    const link = node('a'); link.href = watchURL(item); link.setAttribute('aria-label',`More about ${cleanName(item.name)}`);
    const sources = [...new Set([imageURL(item.backdrop),imageURL(item.poster)].filter(Boolean))];
    if (sources.length) {
      const image = node('img'); image.alt = ''; image.loading = 'lazy'; image.decoding = 'async';
      let sourceIndex = 0;
      image.addEventListener('error',() => { if (sourceIndex < sources.length) image.src = sources[sourceIndex++]; else image.hidden = true; });
      image.src = sources[sourceIndex++]; link.append(image);
    }
    const glare = node('span','platform-film-glare'); glare.setAttribute('aria-hidden','true');
    const play = node('a','platform-film-play'); play.href = playURL(item); play.setAttribute('aria-label',`Play ${cleanName(item.name)}`); play.append(icon('play'));
    const save = node('button','platform-film-save'); save.type = 'button'; save.dataset.platformSave = identity(item); save.setAttribute('aria-pressed',String(saved.has(identity(item)))); save.setAttribute('aria-label',`Add ${cleanName(item.name)} to My List`); save.append(icon(saved.has(identity(item)) ? 'check' : 'plus'));
    art.append(link,glare,play,save);
    const title = node('a','platform-film-title',cleanName(item.name)); title.href = watchURL(item);
    const meta = node('div','platform-film-meta');
    meta.append(node('span','platform-film-kind',item.type === 'series' ? 'SERIES' : 'MOVIE'),node('span','',item.year || ''));
    if (Number(item.rating) > 0) { const rating = node('span','platform-film-rating'); rating.append(icon('star'),document.createTextNode(Number(item.rating).toFixed(1))); meta.append(rating); }
    card.append(art,title,meta);
    return card;
  }
  function skeletons(rail) { rail.replaceChildren(...Array.from({length:4},() => { const skeleton = node('div','platform-film-skeleton'); skeleton.setAttribute('aria-hidden','true'); return skeleton; })); rail.setAttribute('aria-busy','true'); }
  function syncRailArrows(key) {
    const rail = $(`#platform-rail-${key}`);
    const previous = $(`[data-platform-scroll="${key}"][data-direction="-1"]`);
    const next = $(`[data-platform-scroll="${key}"][data-direction="1"]`);
    previous.disabled = rail.scrollLeft <= 2;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
  }
  async function loadRow(key, turn = generation) {
    if (!platform) return;
    const signature = `${turn}:${key}`;
    if (rowRequests.get(key) === signature) return;
    rowRequests.set(key,signature);
    const rail = $(`#platform-rail-${key}`);
    const status = $(`#platform-status-${key}`);
    status.replaceChildren(); skeletons(rail);
    try {
      const data = await catalogFor(key);
      if (turn !== generation) return;
      const seen = new Set();
      const values = (Array.isArray(data.results) ? data.results : []).filter(item => item?.id && item.name && ['movie','series'].includes(item.type) && !seen.has(identity(item)) && seen.add(identity(item))).slice(0,key === 'top' ? 10 : 20);
      rail.replaceChildren(...values.map((item,index) => cardFor(item,index,key === 'top'))); rail.scrollLeft = 0;
      if (!values.length) status.textContent = `No ${type === 'movie' ? 'movies' : 'TV shows'} are listed in this collection${region === 'GLOBAL' ? '' : ` for ${countryName()}` }.`;
      syncSaved();
    } catch (error) {
      if (turn !== generation) return;
      rail.replaceChildren(); status.textContent = error.name === 'AbortError' ? 'This collection took too long to load.' : error.message;
      const retry = node('button','','Try again'); retry.type = 'button'; retry.addEventListener('click',() => { rowRequests.delete(key); loadRow(key); }); status.append(retry);
    } finally { if (turn === generation) { rail.setAttribute('aria-busy','false'); requestAnimationFrame(() => syncRailArrows(key)); } }
  }
  function pauseHero() { clearTimeout(heroTimer); $('#platform-feature').classList.add('is-paused'); }
  function resumeHero() {
    clearTimeout(heroTimer);
    if (!heroReady || document.hidden || hoveredHero || focusedHero || dialog.open || reducedMotion.matches || heroItems.length < 2) return;
    $('#platform-feature').classList.remove('is-paused'); heroTimer = setTimeout(() => moveHero(1),8000);
  }
  async function showHero(index) {
    if (!heroItems.length) return;
    pauseHero(); heroReady = false;
    const sequence = ++heroSequence;
    heroIndex = (index + heroItems.length) % heroItems.length;
    const item = heroItems[heroIndex]; heroItem = item; known.set(identity(item),item);
    $('#platform-feature-title').textContent = cleanName(item.name);
    $('#platform-feature-kicker').textContent = `#${heroIndex + 1} ON ${platform.name.toUpperCase()} · ${item.type === 'series' ? 'SERIES' : 'MOVIE'}${item.year ? ` · ${item.year}` : ''}`;
    $('#platform-feature-overview').textContent = item.overview || 'Discover this title and more from the collection.';
    const meta = $('#platform-feature-meta'); const stars = node('span','platform-feature-stars');
    const score = Number(item.rating) || 0;
    stars.setAttribute('aria-label',`Rating: ${score ? score.toFixed(1) : 'unrated'} out of 10`);
    for (let position = 0; position < 5; position++) { const star = icon('star'); if (position >= Math.round(score / 2)) star.classList.add('is-empty'); stars.append(star); }
    meta.replaceChildren(stars);
    if (score) meta.append(node('span','',`${Math.round(score * 10)}%`));
    (Array.isArray(item.genres) ? item.genres : [item.genre]).filter(Boolean).slice(0,2).forEach(genre => meta.append(node('span','platform-feature-genre',genre)));
    $('#platform-feature-play').href = playURL(item); $('#platform-feature-info').href = watchURL(item);
    $('#platform-feature-play').removeAttribute('aria-disabled'); $('#platform-feature-info').removeAttribute('aria-disabled');
    const save = $('#platform-feature-save'); save.disabled = false; save.dataset.platformSave = identity(item); syncSaved();
    const dots = $('#platform-feature-dots');
    dots.replaceChildren(...heroItems.map((title,position) => { const button = node('button'); button.type = 'button'; button.className = position < heroIndex ? 'is-complete' : ''; button.setAttribute('aria-label',`Show ${cleanName(title.name)}`); button.setAttribute('aria-current',String(position === heroIndex)); button.addEventListener('click',() => showHero(position)); return button; }));
    let artworkReady = false;
    for (const source of [...new Set([imageURL(item.backdrop),imageURL(item.poster)].filter(Boolean))]) {
      const image = new Image(); image.alt = ''; image.decoding = 'async';
      const ready = new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false),8000);
        image.onload = () => { clearTimeout(timeout); resolve(true); };
        image.onerror = () => { clearTimeout(timeout); resolve(false); };
      });
      image.src = source;
      if (await ready) {
        if (sequence !== heroSequence) return;
        artworkReady = true;
        $('#platform-feature-art').replaceChildren(image);
        document.body.style.setProperty('--platform-backdrop',`url("${source}")`);
        break;
      }
      if (sequence !== heroSequence) return;
    }
    if (sequence !== heroSequence) return;
    if (!artworkReady) { $('#platform-feature-art').replaceChildren(); document.body.style.removeProperty('--platform-backdrop'); }
    heroReady = true;
    $('#platform-feature-prev').disabled = heroItems.length < 2; $('#platform-feature-next').disabled = heroItems.length < 2;
    resumeHero();
  }
  function moveHero(direction) { showHero(heroIndex + direction); }
  function resetView() {
    heroSequence++; heroReady = false; heroItems = []; heroItem = null; pauseHero();
    $('#platform-feature-title').textContent = 'Finding your next favorite…';
    $('#platform-feature-play').setAttribute('aria-disabled','true'); $('#platform-feature-info').setAttribute('aria-disabled','true');
    $('#platform-feature-save').disabled = true; $('#platform-feature-dots').replaceChildren();
    $('#platform-feature-prev').disabled = true; $('#platform-feature-next').disabled = true;
    keys.forEach(key => { skeletons($(`#platform-rail-${key}`)); $(`#platform-status-${key}`).replaceChildren(); });
  }
  function loadView(turn = generation) {
    syncURL(); syncHeadings(); resetView();
    visibleRows.forEach(key => loadRow(key,turn));
    const selectedType = type;
    const country = region;
    ['movie','series'].forEach(mediaType => {
      catalogFor('trending',mediaType,country).then(data => {
        if (turn !== generation) return;
        const values = (Array.isArray(data.results) ? data.results : []).filter(item => item?.id && item.name && item.type === mediaType);
        counts[mediaType] = values.length; updateCounts();
        if (mediaType !== selectedType) return;
        heroItems = values.slice(0,10);
        if (heroItems.length) showHero(0);
        else { $('#platform-feature-title').textContent = platform.name; $('#platform-feature-overview').textContent = `No ${mediaType === 'movie' ? 'movies' : 'TV shows'} are currently listed on this service ${region === 'GLOBAL' ? 'in this catalog' : `in ${countryName()}`}. Try another media type.`; $('#platform-feature-meta').replaceChildren(); }
      }).catch(error => {
        if (turn !== generation || mediaType !== selectedType) return;
        $('#platform-feature-title').textContent = platform.name; $('#platform-feature-overview').textContent = error.name === 'AbortError' ? 'The catalog is taking too long to respond. Try loading the collection again.' : error.message;
      });
    });
  }
  async function loadPlatform() {
    const turn = ++generation;
    platform = null; counts.movie = null; counts.series = null; updateCounts(); resetView();
    const feedback = $('#platform-page-feedback'); feedback.hidden = false; $('#platform-page-message').textContent = 'Loading this platform…'; $('#platform-page-retry').hidden = true;
    $('#platform-country').disabled = true;
    document.querySelectorAll('[data-platform-type]').forEach(button => { button.disabled = true; });
    if (!/^[a-z0-9-]{1,90}$/.test(slug)) {
      $('#platform-name').textContent = 'Choose a streaming service'; $('#platform-page-message').textContent = 'Open the services directory and choose a platform to begin.'; return;
    }
    try {
      const data = await api(`/api/platforms?${new URLSearchParams({platform:slug,region})}`);
      if (turn !== generation) return;
      platform = (data.platforms || []).find(value => value.slug === slug);
      if (!platform) throw new Error('This service is no longer listed. Choose another platform from the directory.');
      document.title = `${platform.name} — Flix4day`;
      $('#platform-name').textContent = platform.name;
      document.body.style.setProperty('--platform-glow',brandGlow(platform.name));
      const logo = $('#platform-service-logo'); logo.replaceChildren();
      if (imageURL(platform.logo)) { const image = node('img'); image.alt = `${platform.name} logo`; image.addEventListener('error',() => logo.replaceChildren(node('span','',platform.name.slice(0,1))),{once:true}); image.src = platform.logo; logo.append(image); }
      else logo.textContent = platform.name.slice(0,1);
      const countries = Array.isArray(data.regions) ? data.regions : [];
      $('#platform-country').replaceChildren(...countries.filter(value => value.code === 'GLOBAL' || /^[A-Z]{2}$/.test(value.code)).map(value => { const option = node('option','',value.name); option.value = value.code; return option; }));
      $('#platform-country').value = region; $('#platform-country').disabled = false;
      document.querySelectorAll('[data-platform-type]').forEach(button => { button.disabled = false; });
      feedback.hidden = true;
      loadView(turn);
    } catch (error) {
      if (turn !== generation) return;
      $('#platform-name').textContent = 'Platform unavailable'; $('#platform-feature-title').textContent = 'Find your next favorite.';
      $('#platform-page-message').textContent = error.name === 'AbortError' ? 'The service took too long to load. Please try again.' : error.message;
      $('#platform-page-retry').hidden = false;
      keys.forEach(key => { $(`#platform-rail-${key}`).replaceChildren(); $(`#platform-rail-${key}`).setAttribute('aria-busy','false'); });
    }
  }
  function openCollection(key = 'trending') {
    if (!platform || !Object.hasOwn(profiles,key)) return;
    collectionKey = key;
    collectionContext = {type,region};
    collectionPage = 0; collectionPages = 0; collectionValues = []; search.value = '';
    $('#platform-catalog-heading').textContent = titleFor(key);
    $('#platform-catalog-kicker').textContent = `${platform.name.toUpperCase()} · ${type === 'movie' ? 'MOVIES' : 'TV SHOWS'} · ${countryName().toUpperCase()}`;
    if (!dialog.open) dialog.showModal();
    pauseHero();
    document.body.style.overflow = 'hidden';
    loadCollectionPage(1);
  }
  async function loadCollectionPage(page = 1) {
    if (!collectionContext || (page > 1 && collectionLoading)) return;
    const token = ++collectionToken;
    collectionLoading = true;
    const grid = $('#platform-catalog-grid'); const status = $('#platform-catalog-status'); const more = $('#platform-catalog-more');
    const query = search.value.trim();
    grid.setAttribute('aria-busy','true'); more.disabled = true;
    status.textContent = query ? 'Finding titles…' : 'Loading the collection…';
    if (page === 1) { collectionValues = []; collectionPage = 0; grid.replaceChildren(); more.hidden = true; }
    try {
      const data = await catalogFor(collectionKey,collectionContext.type,collectionContext.region,page,query);
      if (token !== collectionToken || !dialog.open) return;
      const seen = new Set(collectionValues.map(identity));
      const incoming = (Array.isArray(data.results) ? data.results : []).filter(item => item?.id && item.name && ['movie','series'].includes(item.type) && !seen.has(identity(item)) && seen.add(identity(item)));
      collectionValues.push(...incoming);
      if (page === 1) grid.replaceChildren(...collectionValues.map((item,index) => cardFor(item,index)));
      else { const fragment = document.createDocumentFragment(); incoming.forEach((item,index) => fragment.append(cardFor(item,index))); grid.append(fragment); }
      collectionPage = Number(data.page) || page; collectionPages = Number(data.totalPages) || 0;
      status.textContent = collectionValues.length ? `${collectionValues.length.toLocaleString()} titles shown` : collectionPage < collectionPages ? 'No matches in this batch. Load more to keep looking.' : 'No matching titles in this collection. Try another search or media type.';
      more.hidden = collectionPage >= collectionPages; more.textContent = 'Load more'; syncSaved();
    } catch (error) {
      if (token !== collectionToken || !dialog.open) return;
      status.textContent = error.name === 'AbortError' ? 'The collection took too long to load.' : error.message;
      more.hidden = false; more.textContent = 'Try again';
    } finally {
      if (token === collectionToken) { collectionLoading = false; grid.setAttribute('aria-busy','false'); more.disabled = false; }
    }
  }
  function mountPointerEffects() {
    if (reducedMotion.matches) return;
    let active = null, frame = 0, x = .5, y = .5, targetX = .5, targetY = .5, last = 0;
    const stop = () => { if (active) { active.classList.remove('is-pointer-active'); active.style.removeProperty('--tilt-x'); active.style.removeProperty('--tilt-y'); } active = null; cancelAnimationFrame(frame); frame = 0; last = 0; };
    const animate = now => {
      if (!active) { frame = 0; return; }
      const elapsed = last ? Math.min(now - last,32) : 16; last = now;
      const ease = 1 - Math.exp(-elapsed / 85); x += (targetX - x) * ease; y += (targetY - y) * ease;
      active.style.setProperty('--tilt-x',`${(.5 - y) * 10}deg`); active.style.setProperty('--tilt-y',`${(x - .5) * 12}deg`);
      active.style.setProperty('--pointer-x',`${x * 100}%`); active.style.setProperty('--pointer-y',`${y * 100}%`);
      frame = Math.abs(x - targetX) + Math.abs(y - targetY) > .001 ? requestAnimationFrame(animate) : 0;
    };
    document.addEventListener('pointermove',event => {
      if (event.pointerType === 'touch') return;
      const card = event.target instanceof Element ? event.target.closest('.platform-film-card') : null;
      const bounds = card?.querySelector('.platform-film-art')?.getBoundingClientRect();
      if (!card || !bounds?.width || !bounds.height) { if (active) stop(); return; }
      targetX = Math.max(0,Math.min(1,(event.clientX - bounds.left) / bounds.width)); targetY = Math.max(0,Math.min(1,(event.clientY - bounds.top) / bounds.height));
      if (active !== card) { stop(); active = card; x = targetX; y = targetY; active.classList.add('is-pointer-active'); }
      if (!frame) frame = requestAnimationFrame(animate);
    },{passive:true});
    document.addEventListener('pointerout',event => { if (active && !(event.relatedTarget instanceof Element && event.relatedTarget.closest('.platform-film-card') === active)) stop(); },{passive:true});
  }
  document.addEventListener('click',event => {
    const target = event.target instanceof Element ? event.target : null;
    const save = target?.closest('[data-platform-save]');
    if (save) { event.preventDefault(); toggleSaved(save); return; }
  });
  document.querySelectorAll('[data-platform-type]').forEach(button => button.addEventListener('click',() => {
    if (!platform || type === button.dataset.platformType) return;
    type = button.dataset.platformType; generation++; loadView();
  }));
  $('#platform-country').addEventListener('change',event => {
    if (event.target.value !== 'GLOBAL' && !/^[A-Z]{2}$/.test(event.target.value)) return;
    region = event.target.value; syncURL(); loadPlatform();
  });
  $('#platform-page-retry').addEventListener('click',loadPlatform);
  $('#platform-feature-prev').addEventListener('click',() => moveHero(-1));
  $('#platform-feature-next').addEventListener('click',() => moveHero(1));
  const feature = $('#platform-feature');
  feature.addEventListener('pointerenter',event => { if (event.pointerType === 'mouse') { hoveredHero = true; pauseHero(); } });
  feature.addEventListener('pointerleave',() => { hoveredHero = false; resumeHero(); });
  feature.addEventListener('focusin',() => { focusedHero = true; pauseHero(); });
  feature.addEventListener('focusout',event => { if (!feature.contains(event.relatedTarget)) { focusedHero = false; resumeHero(); } });
  document.addEventListener('visibilitychange',() => { if (document.hidden) pauseHero(); else resumeHero(); });
  document.querySelectorAll('[data-platform-scroll]').forEach(button => button.addEventListener('click',() => {
    const rail = $(`#platform-rail-${button.dataset.platformScroll}`);
    rail.scrollBy({left:Number(button.dataset.direction) * Math.max(rail.clientWidth * .9,200),behavior:reducedMotion.matches ? 'auto' : 'smooth'});
  }));
  keys.forEach(key => {
    const rail = $(`#platform-rail-${key}`);
    rail.addEventListener('scroll',() => syncRailArrows(key),{passive:true});
    if ('ResizeObserver' in window) new ResizeObserver(() => syncRailArrows(key)).observe(rail);
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const key = entry.target.dataset.platformCollection; visibleRows.add(key);
      if (platform) loadRow(key);
    }),{rootMargin:'300px',threshold:0});
    document.querySelectorAll('[data-platform-collection]').forEach(section => observer.observe(section));
  } else keys.forEach(key => visibleRows.add(key));
  $('#platform-catalog-close').addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close(); } });
  dialog.addEventListener('close',() => { collectionToken++; collectionLoading = false; clearTimeout(collectionSearchTimer); document.body.style.overflow = ''; resumeHero(); });
  search.addEventListener('input',() => { clearTimeout(collectionSearchTimer); collectionSearchTimer = setTimeout(() => loadCollectionPage(1),250); });
  $('#platform-catalog-more').addEventListener('click',() => loadCollectionPage(collectionPage + 1));
  const openSearch = () => { openCollection('trending'); if (dialog.open) search.focus({preventScroll:true}); };
  $('#search-toggle')?.setAttribute('aria-label','Search this platform');
  $('#search-toggle')?.setAttribute('aria-controls','platform-catalog');
  $('#search-toggle')?.setAttribute('aria-haspopup','dialog');
  $('#search-toggle')?.removeAttribute('aria-expanded');
  $('#search-toggle')?.addEventListener('click',openSearch);
  document.querySelectorAll('.site-header a[href^="#"]').forEach(link => { link.href = `/index.html${link.getAttribute('href')}`; });
  document.querySelectorAll('.site-header a[href="/index.html#providers"]').forEach(link => { link.href = '/services.html'; });
  window.addEventListener('storage',event => { if (event.key === savedKey) { readSaved(); syncSaved(); } });
  window.addEventListener('pagehide',() => { pauseHero(); heroSequence++; clearTimeout(collectionSearchTimer); controllers.forEach(controller => controller.abort()); },{once:true});
  // Older collection bookmarks now lead to the full Browse all page too.
  if (initialView) { location.replace(browseURL(initialView)); return; }
  mountPointerEffects();
  syncHeadings();
  loadPlatform();
})();
