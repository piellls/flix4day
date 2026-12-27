(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const sorts = {popular:'Most Popular',trending:'Trending This Week',newest:'Newest First',rating:'Top Rated',upcoming:'Coming Soon','now-playing':'Now Playing',hidden:'Hidden Gems',az:'Title A–Z',votes:'Most Voted'};
  const savedKey = '42night-my-list-v2';
  const saved = new Map();
  const known = new Map();
  const controllers = new Set();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const node = (tag,cls = '',value) => { const el = document.createElement(tag); if (cls) el.className = cls; if (value !== undefined) el.textContent = value; return el; };
  const icon = name => { const el = node('i',`fa-solid fa-${name}`); el.setAttribute('aria-hidden','true'); return el; };
  const clean = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,180) : '';
  const identity = item => `${item.type}:${item.id}`;
  const validItem = item => item && Number.isInteger(Number(item.id)) && Number(item.id) > 0 && ['movie','series'].includes(item.type) && clean(item.name);
  const imageURL = value => { try { const url = new URL(value); return url.origin === 'https://image.tmdb.org' && url.pathname.startsWith('/t/p/') ? url.href : ''; } catch { return ''; } };
  const currentYear = new Date().getFullYear();
  const defaults = {movie:['Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Fantasy','History','Horror','Music','Mystery','Romance','Sci-Fi','TV Movie','Thriller','War','Western'],series:['Action & Adventure','Animation','Comedy','Crime','Documentary','Drama','Family','Kids','Mystery','News','Reality','Sci-Fi & Fantasy','Soap','Talk','War & Politics','Western']};
  const tvAliases = {Action:'Action & Adventure',Adventure:'Action & Adventure',Fantasy:'Sci-Fi & Fantasy','Sci-Fi':'Sci-Fi & Fantasy',War:'War & Politics'};
  const movieAliases = {'Action & Adventure':'Action','Sci-Fi & Fantasy':'Sci-Fi','War & Politics':'War'};
  let options = {genres:Object.fromEntries(Object.entries(defaults).map(([key,values]) => [key,values.map(name => ({name}))])),languages:[],countries:[]};
  let state = readState();
  const entry = {...state};
  let values = [], nextPage = 1, pages = 0, total = 0, loading = false, generation = 0, disposed = false, platform = null, toastTimer = 0;
  let optionController;

  function readState() {
    const p = new URLSearchParams(location.search);
    return {type:p.get('type') === 'series' ? 'series' : 'movie',sort:Object.hasOwn(sorts,p.get('sort')) ? p.get('sort') : 'popular',genre:clean(p.get('genre')),year:/^\d{4}$/.test(p.get('year') || '') ? p.get('year') : '',language:/^[a-z]{2}$/.test(p.get('language') || '') ? p.get('language') : '',rating:p.has('rating') && Number(p.get('rating')) > 0 && Number(p.get('rating')) <= 10 ? String(Number(p.get('rating'))) : '',country:/^[A-Z]{2}$/.test(p.get('country') || '') ? p.get('country') : '',platform:clean(p.get('platform')).slice(0,90),region:/^(GLOBAL|[A-Z]{2})$/.test(p.get('region') || '') ? p.get('region') : 'GLOBAL',scope:p.get('scope') === 'country' ? 'country' : 'global',section:p.get('section') === 'saved' ? 'saved' : ''};
  }
  function syncURL(push = false) {
    const p = new URLSearchParams();
    for (const [key,value] of Object.entries(state)) if (value && !(key === 'scope' && value === 'global')) p.set(key,value);
    const url = `${location.pathname}?${p}`;
    if (push && url !== `${location.pathname}${location.search}`) history.pushState(null,'',url); else history.replaceState(null,'',url);
  }
  function currentFrom() { return `${location.pathname}${location.search}`; }
  function watchURL(item) { return `/watch.html?${new URLSearchParams({type:item.type,id:String(item.id),from:currentFrom()})}`; }
  function playURL(item) {
    const p = new URLSearchParams({type:item.type,id:String(item.id),from:currentFrom(),action:'play',demo:'1',title:clean(item.name)});
    for (const key of ['poster','backdrop']) if (imageURL(item[key])) p.set(key,item[key]);
    return `/player.html?${p}`;
  }
  function readSaved() {
    saved.clear();
    try { const data = JSON.parse(localStorage.getItem(savedKey) || '[]'); if (Array.isArray(data)) data.filter(validItem).forEach(item => saved.set(identity(item),item)); } catch { /* Browsing works without storage. */ }
  }
  function announce(value) { clearTimeout(toastTimer); $('#browse-toast').textContent = value; $('#browse-toast').hidden = false; toastTimer = setTimeout(() => { $('#browse-toast').hidden = true; },2600); }
  function syncSaveButtons() {
    document.querySelectorAll('[data-browse-save]').forEach(button => { const item = known.get(button.dataset.browseSave); if (!item) return; const active = saved.has(identity(item)); button.setAttribute('aria-pressed',String(active)); button.setAttribute('aria-label',`${active ? 'Remove' : 'Save'} ${item.name}${active ? ' from' : ' to'} my list`); button.replaceChildren(icon(active ? 'check' : 'plus')); });
  }
  function toggleSaved(button) {
    const item = known.get(button.dataset.browseSave); if (!item) return;
    const key = identity(item), had = saved.has(key);
    if (had) saved.delete(key); else saved.set(key,item);
    let persisted = true;
    try { localStorage.setItem(savedKey,JSON.stringify([...saved.values()])); } catch { persisted = false; }
    syncSaveButtons();
    announce(persisted ? had ? 'Removed from my list' : 'Saved to my list' : 'Saved for this visit');
    if (state.section === 'saved') load(true);
  }
  function genreNames() { return (options.genres[state.type] || []).map(value => value.name); }
  function compatibleGenre(value) {
    const mapped = state.type === 'series' ? tvAliases[value] || value : movieAliases[value] || value;
    return genreNames().includes(mapped) ? mapped : '';
  }
  function setSelect(id,value) {
    const select = $(id);
    if (value && ![...select.options].some(option => option.value === value)) select.add(new Option(value,value));
    select.value = value;
  }
  function renderControls() {
    const savedCollection = state.section === 'saved';
    if (savedCollection && ['trending','now-playing','hidden'].includes(state.sort)) { state.sort = 'popular'; syncURL(); }
    document.querySelectorAll('[data-browse-type]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.browseType === state.type)));
    document.querySelectorAll('[data-browse-sort]').forEach(button => {
      button.setAttribute('aria-pressed',String(button.dataset.browseSort === state.sort));
      button.disabled = savedCollection && ['trending','now-playing'].includes(button.dataset.browseSort);
      button.title = button.disabled ? 'Choose this collection outside My List' : '';
    });
    $('#browse-more-sorts option[value="hidden"]').disabled = savedCollection;
    $('#browse-more-sorts').value = ['az','votes','hidden'].includes(state.sort) ? state.sort : '';
    $('#browse-more-sorts').dataset.empty = String(!['az','votes','hidden'].includes(state.sort));
    $('#browse-upcoming-sort').textContent = state.type === 'series' ? 'Upcoming Shows' : 'Upcoming Movies';
    $('#browse-playing-sort').textContent = state.type === 'series' ? 'On the Air' : 'Now Playing';
    const sortName = state.sort === 'now-playing' && state.type === 'series' ? 'On the Air' : sorts[state.sort];
    $('#browse-heading-name').textContent = state.section === 'saved' ? 'My List' : state.genre || sortName;
    $('#browse-heading-type').textContent = state.type === 'series' ? 'TV Shows' : 'Movies';
    document.title = `${$('#browse-heading-name').textContent} · ${$('#browse-heading-type').textContent} — Flix4day`;
    const genreList = $('#browse-genres');
    const names = [...genreNames()];
    if (state.genre && !names.includes(state.genre)) names.unshift(state.genre);
    genreList.replaceChildren(...['',...new Set(names)].map(name => { const b = node('button','',name || 'All genres'); b.type = 'button'; b.dataset.browseGenre = name; b.setAttribute('aria-pressed',String(state.genre === name)); return b; }));
    setSelect('#browse-year',state.year); setSelect('#browse-language',state.language); setSelect('#browse-country',state.country); setSelect('#browse-rating',state.rating);
    $('#browse-language').disabled = state.section === 'saved'; $('#browse-country').disabled = state.section === 'saved';
    document.querySelectorAll('[data-browse-nav]').forEach(link => { if (link.dataset.browseNav === state.type) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current'); });
    $('#browse-active-filter').textContent = [state.genre,state.year,state.rating ? `${state.rating}+ rating` : ''].filter(Boolean).join(' · ');
    $('#browse-active-filter').hidden = !$('#browse-active-filter').textContent;
    renderContext();
  }
  function renderContext() {
    const context = $('#browse-context'); context.replaceChildren();
    if (state.section === 'saved') { context.textContent = 'Your saved movies and shows, together in one place.'; context.hidden = false; return; }
    if (!state.platform) { context.hidden = true; return; }
    const link = node('a','',platform?.name || 'Platform collection');
    link.href = `/platform.html?${new URLSearchParams({platform:state.platform,collection:state.type,region:state.region,scope:state.scope})}`;
    context.append('Streaming on ',link);
    const market = platform?.catalogRegion;
    if (market && market !== 'GLOBAL') context.append(` · ${market} catalog`);
    context.hidden = false;
  }
  function change(patch) {
    state = {...state,...patch};
    if (Object.hasOwn(patch,'type')) state.genre = compatibleGenre(state.genre);
    if (state.section === 'saved') { state.language = ''; state.country = ''; }
    platform = null; syncURL(true); renderControls(); load(true);
  }
  function makeCard(item,index) {
    known.set(identity(item),item);
    const card = node('article','browse-card');
    const art = node('div','browse-card-art');
    const link = node('a','browse-card-link'); link.href = watchURL(item); link.setAttribute('aria-label',`View ${item.name}`); link.append(icon(item.type === 'series' ? 'tv' : 'film'));
    const first = imageURL(item.backdrop) || imageURL(item.poster), fallback = imageURL(item.poster);
    if (first) { const img = node('img','browse-card-image'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; let tried = false; img.onerror = () => { if (!tried && fallback && fallback !== img.src) { tried = true; img.src = fallback; } else img.hidden = true; }; img.src = first; link.append(img); }
    const rank = node('span','browse-card-rank',String(index)); rank.setAttribute('aria-hidden','true');
    const play = node('a','browse-play'); play.href = playURL(item); play.setAttribute('aria-label',`Play ${item.name}`); play.append(icon('play'));
    const save = node('button','browse-save'); save.type = 'button'; save.dataset.browseSave = identity(item);
    art.append(link,rank,play,save);
    const name = node('a','browse-card-title',item.name); name.href = watchURL(item); name.title = item.name;
    const meta = node('p','browse-card-meta'); meta.append(node('span','browse-card-type',item.type === 'series' ? 'TV SHOW' : 'MOVIE'),node('span','',clean(String(item.year || ''))));
    if (Number(item.rating) > 0) { const score = node('span','browse-card-score'); score.append(icon('star'),document.createTextNode(Number(item.rating).toFixed(1))); meta.append(score); }
    card.append(art,name,meta); return card;
  }
  function renderFeature() {
    const feature = $('#browse-feature'), item = values[0];
    feature.hidden = !item; if (!item) return;
    $('#browse-feature-title').textContent = item.name;
    $('#browse-feature-kicker').textContent = `#1 · ${state.section === 'saved' ? 'MY LIST' : $('#browse-heading-name').textContent}`;
    const meta = $('#browse-feature-meta'); meta.replaceChildren();
    if (Number(item.rating) > 0) meta.append(icon('star'),document.createTextNode(Number(item.rating).toFixed(1)));
    if (item.year) meta.append(node('span','',item.year));
    $('#browse-feature-overview').textContent = item.overview || 'Discover this title and explore its cast, trailers, and more.';
    $('#browse-feature-action').href = watchURL(item);
    const img = $('#browse-feature-image'), src = imageURL(item.backdrop) || imageURL(item.poster), fallback = imageURL(item.poster);
    img.hidden = !src; img.onerror = () => { if (fallback && img.src !== fallback) img.src = fallback; else img.hidden = true; };
    if (src) img.src = src; else img.removeAttribute('src');
  }
  function updateResults() {
    const count = values.length.toLocaleString(), available = Number.isFinite(total) ? Math.max(values.length,total).toLocaleString() : '';
    $('#browse-count').textContent = `SHOWING ${count}${available ? ` OF ${available}` : ''} TITLES`;
    $('#browse-grid').replaceChildren(...values.slice(1).map((item,index) => makeCard(item,index + 2)));
    renderFeature(); syncSaveButtons();
    $('#browse-load-more').hidden = state.section === 'saved' || nextPage > pages;
    $('#browse-load-more').disabled = loading;
    $('#browse-end').hidden = !values.length || nextPage <= pages || state.section === 'saved';
  }
  function showFeedback(message,retry = false) { $('#browse-feedback').hidden = !message; $('#browse-message').textContent = message; $('#browse-retry').hidden = !retry; }
  function savedValues() {
    let result = [...saved.values()].filter(item => item.type === state.type)
      .filter(item => !state.genre || (Array.isArray(item.genres) ? item.genres : [item.genre]).includes(state.genre))
      .filter(item => !state.year || String(item.year) === state.year)
      .filter(item => !state.rating || Number(item.rating) >= Number(state.rating));
    if (state.sort === 'upcoming') result = result.filter(item => item.date && item.date > new Date().toISOString().slice(0,10));
    result.sort((a,b) => state.sort === 'rating' || state.sort === 'hidden' ? Number(b.rating || 0) - Number(a.rating || 0) : state.sort === 'upcoming' ? String(a.date || a.year || '').localeCompare(String(b.date || b.year || '')) : state.sort === 'newest' ? String(b.date || b.year || '').localeCompare(String(a.date || a.year || '')) : state.sort === 'az' ? a.name.localeCompare(b.name) : state.sort === 'votes' ? Number(b.voteCount || 0) - Number(a.voteCount || 0) : Number(b.popularity || 0) - Number(a.popularity || 0));
    return result;
  }
  async function apiPage(page,signal) {
    const p = new URLSearchParams({type:state.type,sort:state.sort,page:String(page),region:state.region});
    for (const key of ['genre','year','language','rating','country','platform']) if (state[key]) p.set(key,state[key]);
    const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL(`/api/browse?${p}`) : `/api/browse?${p}`,{signal,credentials:'same-origin',headers:{Accept:'application/json'}});
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.error) throw new Error(data.error || 'This collection could not be loaded.');
    return data;
  }
  async function load(reset = false) {
    if (loading && !reset) return;
    const token = ++generation;
    if (reset) { controllers.forEach(controller => controller.abort()); controllers.clear(); values = []; known.clear(); nextPage = 1; pages = 0; total = 0; $('#browse-feature').hidden = true; $('#browse-load-more').hidden = true; $('#browse-end').hidden = true; $('#browse-count').textContent = 'LOADING TITLES'; $('#browse-grid').replaceChildren(...Array.from({length:10},() => {const el = node('div','browse-skeleton');el.setAttribute('aria-hidden','true');return el;})); }
    if (state.section === 'saved') {
      loading = false; values = savedValues(); values.forEach(item => known.set(identity(item),item)); total = values.length; pages = 0; nextPage = 1; updateResults(); $('#browse-grid').setAttribute('aria-busy','false'); showFeedback(values.length ? '' : 'No saved titles match. Save movies and shows with the plus button to build your list.'); return;
    }
    loading = true; $('#browse-grid').setAttribute('aria-busy','true'); $('#browse-load-more').disabled = true;
    $('#browse-load-more').textContent = 'Loading…'; showFeedback(reset ? 'Finding your next watch…' : '');
    const controller = new AbortController(); controllers.add(controller);
    const timeout = setTimeout(() => controller.abort(),45000);
    const start = nextPage;
    try {
      const batch = await Promise.allSettled([apiPage(start,controller.signal),apiPage(start + 1,controller.signal)]);
      if (disposed || token !== generation) return;
      if (batch[0].status !== 'fulfilled') throw batch[0].reason;
      const first = batch[0].value;
      pages = Math.max(0,Math.min(500,Number(first.totalPages) || 0));
      total = Number.isFinite(first.accessibleResults) ? first.accessibleResults : Number.isFinite(first.totalResults) ? first.totalResults : null;
      if (first.platform) platform = first.platform;
      if (Object.hasOwn(sorts,first.sort) && first.sort !== state.sort) { state.sort = first.sort; syncURL(); renderControls(); }
      renderContext();
      const incoming = [...(Array.isArray(first.results) ? first.results : [])]; nextPage = start + 1;
      let partial = false;
      if (start + 1 <= pages) {
        if (batch[1].status === 'fulfilled') { incoming.push(...(Array.isArray(batch[1].value.results) ? batch[1].value.results : [])); nextPage = start + 2; }
        else partial = true;
      }
      const seen = new Set(values.map(identity));
      incoming.filter(validItem).forEach(item => { const key = identity(item); if (item.type === state.type && !seen.has(key)) { seen.add(key); known.set(key,item); values.push(item); } });
      loading = false; updateResults();
      showFeedback(partial ? 'Some titles could not load. Try loading the next batch again.' : values.length ? '' : 'No titles match these filters. Try another genre, year, or media type.',partial);
    } catch (error) {
      if (disposed || token !== generation) return;
      loading = false; if (reset) $('#browse-grid').replaceChildren();
      $('#browse-count').textContent = values.length ? `SHOWING ${values.length.toLocaleString()} TITLES` : 'COLLECTION UNAVAILABLE';
      showFeedback(error.name === 'AbortError' ? 'This collection took too long to load. Please try again.' : error.message,true);
    } finally {
      clearTimeout(timeout); controllers.delete(controller);
      if (token === generation && !disposed) { loading = false; $('#browse-grid').setAttribute('aria-busy','false'); $('#browse-load-more').disabled = false; $('#browse-load-more').replaceChildren(document.createTextNode('Load more titles '),icon('arrow-down')); }
    }
  }
  function optionList(select,data,value) {
    const initial = select.options[0].cloneNode(true); select.replaceChildren(initial);
    data.forEach(item => { if (typeof item.code === 'string' && typeof item.name === 'string') select.add(new Option(item.name,item.code)); });
    setSelect(`#${select.id}`,value);
  }
  async function loadOptions() {
    optionController?.abort(); optionController = new AbortController();
    const timeout = setTimeout(() => optionController.abort(),25000);
    try {
      const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL('/api/browse-options') : '/api/browse-options',{signal:optionController.signal,credentials:'same-origin',headers:{Accept:'application/json'}});
      const data = await response.json(); if (!response.ok || data.error) throw new Error('Filter names could not load');
      if (disposed) return;
      for (const type of ['movie','series']) if (Array.isArray(data.genres?.[type])) options.genres[type] = data.genres[type].filter(value => typeof value.name === 'string');
      options.languages = Array.isArray(data.languages) ? data.languages : [];
      options.countries = Array.isArray(data.countries) ? data.countries : [];
      const normalizedGenre = compatibleGenre(state.genre); if (normalizedGenre) state.genre = normalizedGenre;
      optionList($('#browse-language'),options.languages,state.language); optionList($('#browse-country'),options.countries,state.country);
      $('#browse-options-note').hidden = true; syncURL(); renderControls();
    } catch { if (!disposed) $('#browse-options-note').hidden = false; }
    finally { clearTimeout(timeout); }
  }
  for (let year = currentYear + 5; year >= 1870; year--) $('#browse-year').add(new Option(String(year),String(year)));
  document.addEventListener('click',event => {
    const target = event.target instanceof Element ? event.target : null;
    const save = target?.closest('[data-browse-save]'); if (save) { event.preventDefault(); toggleSaved(save); return; }
    const genre = target?.closest('[data-browse-genre]'); if (genre) { const name = genre.dataset.browseGenre; change({genre:name}); [...document.querySelectorAll('[data-browse-genre]')].find(button => button.dataset.browseGenre === name)?.focus({preventScroll:true}); }
  });
  document.querySelectorAll('[data-browse-type]').forEach(button => button.addEventListener('click',() => { if (state.type !== button.dataset.browseType) change({type:button.dataset.browseType}); }));
  document.querySelectorAll('[data-browse-sort]').forEach(button => button.addEventListener('click',() => { if (state.sort !== button.dataset.browseSort) change({sort:button.dataset.browseSort}); }));
  $('#browse-more-sorts').addEventListener('change',event => { if (event.target.value) change({sort:event.target.value}); });
  for (const key of ['year','language','rating','country']) $(`#browse-${key}`).addEventListener('change',event => change({[key]:event.target.value}));
  $('#browse-reset').addEventListener('click',() => { state = {...entry,genre:'',year:'',language:'',rating:'',country:''}; platform = null; syncURL(true); renderControls(); load(true); });
  $('#browse-load-more').addEventListener('click',() => load());
  $('#browse-retry').addEventListener('click',() => load(!values.length));
  $('#browse-options-retry').addEventListener('click',loadOptions);
  const legacySearchToggle = $('#search-toggle');
  if (legacySearchToggle) {
    const toggleSearch = () => { const panel = $('#search-panel'); const open = panel.hidden; panel.hidden = !open; legacySearchToggle.setAttribute('aria-expanded',String(open)); if (open) { document.dispatchEvent(new CustomEvent('cinelya:panel-open',{detail:'search'})); $('#search-box').focus(); } };
    legacySearchToggle.addEventListener('click',toggleSearch);
    $('#search-close')?.addEventListener('click',() => { $('#search-panel').hidden = true; legacySearchToggle.setAttribute('aria-expanded','false'); legacySearchToggle.focus(); });
    $('#search-feedback').textContent = 'Search all movies and TV shows.';
    $('#search-form').addEventListener('submit',event => { event.preventDefault(); const q = $('#search-box').value.trim().slice(0,160); if (q) location.assign(`/search.html?${new URLSearchParams({q})}`); });
    document.addEventListener('cinelya:panel-open',event => { if (event.detail !== 'search') { $('#search-panel').hidden = true; legacySearchToggle.setAttribute('aria-expanded','false'); } });
    document.addEventListener('keydown',event => { if (event.key === 'Escape' && !$('#search-panel').hidden) $('#search-close').click(); });
    document.addEventListener('click',event => { if (!$('#search-panel').hidden && event.target instanceof Element && !event.target.closest('.header-search')) { $('#search-panel').hidden = true; legacySearchToggle.setAttribute('aria-expanded','false'); } });
  }
  document.querySelectorAll('.site-header a[href^="#"]').forEach(link => { link.href = `/index.html${link.getAttribute('href')}`; });
  document.querySelectorAll('.site-header a[href="/index.html#providers"]').forEach(link => { link.href = '/services.html'; });
  if (!reduced.matches) document.addEventListener('pointermove',event => {
    if (event.pointerType === 'touch') return;
    const card = event.target instanceof Element ? event.target.closest('.browse-card') : null;
    document.querySelectorAll('.browse-card.is-pointer-active').forEach(el => { if (el !== card) { el.classList.remove('is-pointer-active'); el.style.removeProperty('--tilt-x'); el.style.removeProperty('--tilt-y'); } });
    if (!card) return;
    const bounds = card.querySelector('.browse-card-art').getBoundingClientRect();
    const x = Math.max(0,Math.min(1,(event.clientX - bounds.left) / bounds.width)), y = Math.max(0,Math.min(1,(event.clientY - bounds.top) / bounds.height));
    card.classList.add('is-pointer-active'); card.style.setProperty('--tilt-x',`${(.5 - y) * 7}deg`); card.style.setProperty('--tilt-y',`${(x - .5) * 8}deg`); card.style.setProperty('--pointer-x',`${x * 100}%`); card.style.setProperty('--pointer-y',`${y * 100}%`);
  },{passive:true});
  window.addEventListener('popstate',() => { state = readState(); platform = null; renderControls(); load(true); });
  window.addEventListener('storage',event => { if (event.key === savedKey) { readSaved(); if (state.section === 'saved') load(true); else syncSaveButtons(); } });
  window.addEventListener('pagehide',() => { disposed = true; controllers.forEach(controller => controller.abort()); optionController?.abort(); clearTimeout(toastTimer); },{once:true});
  window.addEventListener('pageshow',event => { if (event.persisted) location.reload(); });
  readSaved(); renderControls(); syncURL(); loadOptions(); load(true);
})();
