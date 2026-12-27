(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const input = $('#title-search-input');
  const grid = $('#title-search-results');
  const status = $('#title-search-status');
  const more = $('#title-search-more');
  const retry = $('#title-search-retry');
  const clear = $('#title-search-clear');
  const savedKey = '42night-my-list-v2';
  let saved = new Map();
  let query = '';
  let type = 'all';
  let page = 0;
  let totalPages = 0;
  let timer = 0;
  let controller = null;
  let sequence = 0;
  let composing = false;
  let correction = null;
  let exactSearch = false;
  const seen = new Set();
  const clean = value => String(value || '').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,160);
  const keyOf = item => `${item.type}:${item.id}`;
  const translate = value => window.olloflixLanguage?.translate(value) || value;
  const validItem = item => item && Number.isInteger(Number(item.id)) && Number(item.id) > 0 && ['movie','series'].includes(item.type) && clean(item.name);
  function readSaved() {
    try {
      const values = JSON.parse(localStorage.getItem(savedKey) || '[]');
      saved = new Map((Array.isArray(values) ? values : []).filter(validItem).map(item => [keyOf(item),item]));
    } catch { saved = new Map(); }
  }
  function readURL() {
    const params = new URLSearchParams(location.search);
    query = clean(params.get('q'));
    type = ['movie','series'].includes(params.get('type')) ? params.get('type') : 'all';
    exactSearch = params.get('exact') === '1';
    if (!exactSearch) query = clean(params.get('original')) || query;
    correction = null;
    input.value = query;
  }
  function syncURL() {
    const params = new URLSearchParams();
    if (query) params.set('q',query);
    if (type !== 'all') params.set('type',type);
    if (correction && correction.corrected === query) params.set('original',correction.original);
    if (exactSearch) params.set('exact','1');
    const path = `/search.html${params.size ? `?${params}` : ''}`;
    if (path !== `${location.pathname}${location.search}`) history.replaceState(null,'',path);
    clear.hidden = !input.value;
    document.querySelectorAll('[data-search-type]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.searchType === type)));
  }
  function renderCorrection() {
    $('#title-search-correction').hidden = !correction;
    $('#title-search-corrected').textContent = correction?.corrected || '';
    $('#title-search-original-query').textContent = correction?.original || '';
  }
  async function searchCatalog(term, pageNumber, signal, allowCorrection = false) {
    const params = new URLSearchParams({tab:type,query:term,page:String(pageNumber),autocorrect:allowCorrection ? '1' : '0'});
    const path = `/api/catalog?${params}`;
    const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL(path) : path,{signal,credentials:'same-origin',headers:{Accept:'application/json'}});
    const data = await response.json();
    if (!response.ok || data.error) throw new Error('Search is temporarily unavailable.');
    return data;
  }
  async function findCorrection(term, results, signal) {
    const spelling = window.olloflixSearchCorrection;
    if (!spelling?.canCorrectSearch(term) || spelling.hasUnchangedSearchMatch(term,results)) return '';
    const fromResults = spelling.chooseSearchCorrection(term,results);
    if (fromResults) return fromResults;
    const lookups = await Promise.allSettled(spelling.correctionLookups(term).map(lookup => searchCatalog(lookup,1,signal)));
    if (signal.aborted) return '';
    const candidates = lookups.flatMap(result => result.status === 'fulfilled' && Array.isArray(result.value.results) ? result.value.results.filter(validItem) : []);
    return spelling.chooseSearchCorrection(term,[...results,...candidates]);
  }
  function imageURL(value) {
    try {
      const url = new URL(value);
      return url.protocol==='https:' && (url.hostname==='upload.wikimedia.org'||url.hostname==='image.tmdb.org'||url.hostname==='static.tvmaze.com'||url.hostname.endsWith('.mzstatic.com')) ? url.href : '';
    } catch { return ''; }
  }
  function syncSave(button) {
    const isSaved = saved.has(button.dataset.searchSave);
    button.setAttribute('aria-pressed',String(isSaved));
    button.setAttribute('aria-label',translate(isSaved ? 'Remove from Saved' : 'Add to Saved'));
    button.querySelector('i').className = `${isSaved ? 'fa-solid' : 'fa-regular'} fa-bookmark`;
  }
  function cardFor(item) {
    const card = document.createElement('article');
    card.className = 'title-search-card';
    const link = document.createElement('a');
    link.className = 'title-search-card-link';
    link.href = `/watch.html?${new URLSearchParams({type:item.type,id:String(item.id),from:`${location.pathname}${location.search}`})}`;
    const poster = document.createElement('div');
    poster.className = 'title-search-poster';
    poster.setAttribute('aria-hidden','true');
    const fallback = document.createElement('i');
    fallback.className = `fa-solid ${item.type === 'series' ? 'fa-tv' : 'fa-film'}`;
    poster.append(fallback);
    const source = imageURL(item.poster);
    if (source) {
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.addEventListener('error',() => image.remove(),{once:true});
      image.src = source;
      poster.append(image);
    }
    const title = document.createElement('h3');
    title.textContent = clean(item.name);
    title.title = clean(item.name);
    title.setAttribute('data-media-title','');
    title.setAttribute('translate','no');
    title.dir = 'auto';
    const meta = document.createElement('div');
    meta.className = 'title-search-meta';
    for (const value of [item.year,item.type === 'series' ? 'TV Shows' : 'Movie'].filter(Boolean)) {
      const label = document.createElement('span');
      label.textContent = String(value);
      meta.append(label);
    }
    if (Number(item.rating) > 0) {
      const rating = document.createElement('span');
      rating.className = 'title-search-rating';
      const star = document.createElement('i');
      star.className = 'fa-solid fa-star';
      star.setAttribute('aria-hidden','true');
      rating.append(star,Number(item.rating).toFixed(1));
      meta.append(rating);
    }
    link.append(poster,title,meta);
    const bookmark = document.createElement('button');
    bookmark.className = 'title-search-save';
    bookmark.type = 'button';
    bookmark.dataset.searchSave = keyOf(item);
    const bookmarkIcon = document.createElement('i');
    bookmarkIcon.setAttribute('aria-hidden','true');
    bookmark.append(bookmarkIcon);
    syncSave(bookmark);
    bookmark.addEventListener('click',() => {
      readSaved();
      if (saved.has(keyOf(item))) saved.delete(keyOf(item));
      else saved.set(keyOf(item),item);
      try { localStorage.setItem(savedKey,JSON.stringify([...saved.values()])); }
      catch { status.textContent = 'Saved for this visit. Browser storage is unavailable.'; }
      syncSave(bookmark);
    });
    card.append(link,bookmark);
    return card;
  }
  function skeletons() {
    grid.replaceChildren(...Array.from({length:6},() => {
      const skeleton = document.createElement('div');
      skeleton.className = 'title-search-skeleton';
      skeleton.setAttribute('aria-hidden','true');
      skeleton.append(document.createElement('div'));
      return skeleton;
    }));
  }
  async function load(append = false) {
    const token = ++sequence;
    controller?.abort();
    controller = new AbortController();
    const activeController = controller;
    $('#title-search-section').hidden = !query;
    renderCorrection();
    retry.hidden = true;
    $('#title-search-empty').hidden = true;
    more.hidden = !append;
    more.disabled = true;
    if (!append) {
      seen.clear(); page = 0; totalPages = 0;
      $('#title-search-count').textContent = '';
      grid.replaceChildren();
    }
    if (!query) {
      status.textContent = 'Start typing to search movies and series from every year.';
      grid.setAttribute('aria-busy','false');
      return;
    }
    status.textContent = 'Searching movies & series…';
    grid.setAttribute('aria-busy','true');
    if (!append) skeletons();
    try {
      const term = query;
      const allowCorrection = !append && !exactSearch && !correction;
      let data = await searchCatalog(term,page + 1,activeController.signal,allowCorrection);
      if (token !== sequence) return;
      if (allowCorrection) {
        let corrected = clean(data.searchCorrection?.correctedQuery);
        if (!corrected) {
          try {
            const matches = Array.isArray(data.results) ? data.results.filter(validItem) : [];
            const candidate = await findCorrection(term,matches,activeController.signal);
            if (candidate && !activeController.signal.aborted) {
              const alternative = await searchCatalog(candidate,1,activeController.signal);
              if (Array.isArray(alternative.results) && alternative.results.some(validItem)) {
                data = alternative;
                corrected = candidate;
              }
            }
          } catch {
            // A failed correction can still show the original results.
          }
        }
        if (token !== sequence) return;
        if (corrected && corrected !== term) {
          correction = {original:term,corrected};
          query = corrected;
          input.value = corrected;
          syncURL();
          renderCorrection();
        }
      }
      if (!append) grid.replaceChildren();
      const fragment = document.createDocumentFragment();
      for (const item of Array.isArray(data.results) ? data.results : []) {
        if (!validItem(item) || seen.has(keyOf(item))) continue;
        seen.add(keyOf(item));
        fragment.append(cardFor(item));
      }
      grid.append(fragment);
      page++;
      totalPages = Math.min(500,Math.max(0,Number(data.totalPages) || 0));
      $('#title-search-count').textContent = seen.size.toLocaleString();
      $('#title-search-empty').hidden = seen.size > 0;
      status.textContent = '';
      more.hidden = page >= totalPages;
    } catch (error) {
      if (activeController.signal.aborted || token !== sequence) return;
      if (!append) grid.replaceChildren();
      status.textContent = 'Search is temporarily unavailable.';
      retry.hidden = false;
      retry.dataset.append = String(append);
      more.hidden = true;
    } finally {
      if (token === sequence) {
        grid.setAttribute('aria-busy','false');
        more.disabled = false;
      }
    }
  }
  function queue() {
    clearTimeout(timer);
    controller?.abort();
    sequence++;
    correction = null;
    exactSearch = false;
    renderCorrection();
    query = clean(input.value);
    syncURL();
    if (composing) return;
    if (!query) { load(); return; }
    $('#title-search-section').hidden = false;
    grid.replaceChildren();
    seen.clear();
    $('#title-search-count').textContent = '';
    $('#title-search-empty').hidden = true;
    retry.hidden = true;
    more.hidden = true;
    status.textContent = 'Searching movies & series…';
    timer = window.setTimeout(() => load(),280);
  }
  input.addEventListener('input',event => { if (!event.isComposing) queue(); });
  input.addEventListener('compositionstart',() => { composing = true; clearTimeout(timer); controller?.abort(); sequence++; });
  input.addEventListener('compositionend',() => { composing = false; queue(); });
  $('#title-search-form').addEventListener('submit',event => {
    event.preventDefault(); clearTimeout(timer); query = clean(input.value); syncURL(); load();
  });
  clear.addEventListener('click',() => { input.value = ''; queue(); input.focus({preventScroll:true}); });
  $('#title-search-original').addEventListener('click',() => {
    if (!correction) return;
    clearTimeout(timer);
    query = correction.original;
    input.value = query;
    correction = null;
    exactSearch = true;
    syncURL();
    load();
  });
  document.querySelectorAll('[data-search-type]').forEach(button => button.addEventListener('click',() => {
    if (type === button.dataset.searchType) return;
    clearTimeout(timer);
    type = button.dataset.searchType;
    query = correction?.original || clean(input.value);
    correction = null;
    input.value = query;
    syncURL();
    load();
  }));
  more.addEventListener('click',() => load(true));
  retry.addEventListener('click',() => load(retry.dataset.append === 'true'));
  window.addEventListener('popstate',() => { clearTimeout(timer); readURL(); syncURL(); load(); });
  window.addEventListener('storage',event => {
    if (event.key !== savedKey) return;
    readSaved(); document.querySelectorAll('[data-search-save]').forEach(syncSave);
  });
  window.addEventListener('pagehide',() => { clearTimeout(timer); controller?.abort(); });
  $('#search-toggle').addEventListener('click',event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); input.focus();
  });
  readSaved(); readURL(); syncURL(); load();
  if (!query && matchMedia('(hover:hover) and (pointer:fine)').matches) input.focus({preventScroll:true});
})();
