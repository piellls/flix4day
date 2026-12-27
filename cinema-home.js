(() => {
  'use strict';
  if (document.body.dataset.page) return;

  const $ = selector => document.querySelector(selector);
  const region = localStorage.getItem('flix4day.region')||'GLOBAL';
  // Public homepage settings are managed in the password-protected panel.
  let panelSettings = {pins:[],hidden:[],cardArtwork:{}};
  function loadPanelSettings() {
    return fetch('/panel-data.json',{cache:'no-store',credentials:'same-origin'})
      .then(response => response.ok ? response.json() : null)
      .then(data => Array.isArray(data?.pins) ? data : null)
      .catch(() => null);
  }
  const panelReady = loadPanelSettings().then(data => { if (data) panelSettings = data; });
  const titleHidden = item => {
    const blocked = panelSettings.hidden || [];
    return blocked.includes(String(item.id)) || blocked.includes(`${item.type}:${item.id}`);
  };
  function rankTitles(type, natural) {
    const savedRanks = panelSettings.top10?.[type];
    const manual = Array.isArray(savedRanks) ? savedRanks
      : (panelSettings.pins || []).filter(item => item.type === type).map((item,index) => ({...item,rank:index + 1}));
    return fillRankedSlots(manual, natural, type);
  }
  function rankToday(natural) {
    const manual = panelSettings.todayTop10;
    return Array.isArray(manual) ? fillRankedSlots(manual, natural) : rankTitles('movie', natural);
  }

  let todayCatalog = null;
  let refreshingPanel = false;
  function rankedSettings(settings) {
    return JSON.stringify([settings.todayTop10, settings.top10 ?? settings.pins, settings.hidden]);
  }
  function popularSettings(settings) {
    return JSON.stringify([settings.popularNow, settings.hidden, settings.cardArtwork, settings.frames]);
  }
  async function refreshPanelSettings() {
    if (document.hidden || refreshingPanel) return;
    refreshingPanel = true;
    try {
      await panelReady;
      const data = await loadPanelSettings();
      if (!data) return;
      const rankingsChanged = rankedSettings(data) !== rankedSettings(panelSettings);
      const popularChanged = popularSettings(data) !== popularSettings(panelSettings);
      panelSettings = data;

      if (popularChanged) loadPopularNow();
      if (!rankingsChanged) return;
      renderContinueWatching();
      if (todayCatalog) renderRail('top-trending',register(rankToday(todayCatalog)),true);
      loadTypeRankings();
    } finally {
      refreshingPanel = false;
    }
  }
  function fillRankedSlots(manual, natural, type) {
    const ranked = Array(10).fill(null);
    const seen = new Set();
    const eligible = item => item?.id && item.name && ['movie','series'].includes(item.type)
      && (!type || item.type === type) && !titleHidden(item) && !seen.has(idOf(item));
    for (const item of manual) {
      const rank = Number(item?.rank);
      if (!eligible(item) || !Number.isInteger(rank) || rank < 1 || rank > ranked.length || ranked[rank - 1]) continue;
      ranked[rank - 1] = item;
      seen.add(idOf(item));
    }
    const automatic = natural.filter(item => eligible(item) && seen.add(idOf(item)));
    let next = 0;
    return ranked.flatMap((item,index) => {
      const title = item || automatic[next++];
      return title ? [{...title,rank:index + 1}] : [];
    });
  }
  const savedKey = '42night-my-list-v2';
  const saved = new Map();
  try {
    const stored = JSON.parse(localStorage.getItem(savedKey) || '[]');
    if (Array.isArray(stored)) stored.forEach(item => {
      if (item && Number.isInteger(Number(item.id)) && Number(item.id) > 0 && ['movie', 'series'].includes(item.type)) saved.set(`${item.type}:${item.id}`, item);
    });
  } catch { /* The catalog remains available when local storage is disabled. */ }

  const api = async (path, signal) => {
    const response = await fetch(path, {credentials:'same-origin', headers:{Accept:'application/json'}, signal});
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.error) throw new Error(data.error || 'The catalog is temporarily unavailable.');
    return data;
  };
  const catalog = (tab, sort = 'popular', extra = {}) => {
    const params = new URLSearchParams({tab, sort, page:'1', ...extra});
    return api(`/api/catalog?${params}`);
  };
  function browse(tab, sort) {
    return api('/api/browse?' + new URLSearchParams({type:tab, sort, page:'1'}));
  }

  async function popularNow() {
    if(window.FLIX_TMDB_ENDPOINT)return api("/api/popular");
    await panelReady;
    const titles = Array.isArray(panelSettings.popularNow)
      ? panelSettings.popularNow : await api('/popular-now.json?v=1');
    const features=await api('/api/features').catch(()=>({}));
    return {results:titles.filter(item => ['movie','series'].includes(item?.type)).map(item=>({...item,trailer:features[item.type+':'+item.id]}))};
  }
  const safeName = value => String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 180);
  const idOf = item => `${item.type}:${item.id}`;
  const formatScore = value => Number(value) > 0 ? Number(value).toFixed(1) : '';
  const mediaText = item => item.type === 'series' ? 'TV SERIES' : 'MOVIE';

  const watchUrl = item => `/watch.html?${new URLSearchParams({type:item.type,id:String(item.id),from:'/index.html'})}`;
  const playUrl = (item, watchingAgain = false) => {
    const from = watchingAgain ? '/index.html#continue-watching' : '/index.html';
    const params = new URLSearchParams({type:item.type,id:String(item.id),from,trailer:'1'});
    if (watchingAgain && item.type === 'series') {
      params.set('season',item.season);
      params.set('episode',item.episode);
    }
    if (item.name) params.set('title', safeName(item.name));
    for (const key of ['poster','backdrop']) if (item[key]) params.set(key,item[key]);
    return `/watch.html?${params}`;
  };
  const genreList = [
    ['Action','#ef4444'],['Adventure','#eab343'],['Animation','#db48a9'],['Comedy','#e9c64b'],
    ['Crime','#64748b'],['Documentary','#a22b40'],['Drama','#9c45d2'],['Family','#35ba65'],
    ['Fantasy','#9670df'],['History','#c9af83'],['Horror','#b63543'],['Music','#c652b9'],
    ['Mystery','#7370e6'],['Romance','#bd3c5b'],['Sci-Fi','#b82939'],['Thriller','#bb303d'],
    ['TV Movie','#873443'],['War','#bd9b61'],['Western','#c78a54'],
  ];
  const movieOnlyGenres = new Set(['History','Horror','Music','Romance','Thriller','TV Movie']);
  let genreTab = 'movie';
  const featuredGenre = 'Action';
  let providerTab = 'movie';
  let selectedProvider = null;
  const phoneMedia = matchMedia('(max-width: 560px)');
  const mediaSelections = {regional:'movie', providers:'movie', rated:'movie', genre:'movie', saved:'all'};
  const mediaSections = [
    {key:'regional', section:'trending', rail:'regional', attribute:'regionTab', label:'New releases media type'},
    {key:'providers', section:'providers', rail:'provider-results', attribute:'providerTab', label:'Provider media type'},
    {key:'rated', section:'top-rated', rail:'top-rated', attribute:'ratedTab', label:'Top rated media type'},
    {key:'genre', section:'browse-genre', rail:'genre-results', attribute:'genreTab', label:'Genre media type'},
    {key:'saved', section:'my-list', rail:'my-list', label:'Saved media type'},
  ];
  function browseURLFor(key, genre = featuredGenre) {
    const selectedType = key === 'genre' ? genreTab : mediaSelections[key];
    const type = selectedType === 'series' ? 'series' : 'movie';
    const query = new URLSearchParams({type,region});
    const sections = {regional:'regional',rated:'top-rated',genre:'genre',saved:'saved'};
    query.set('sort',{rated:'rating',regional:'newest'}[key] || 'popular');
    if (sections[key]) query.set('section',sections[key]);
    if (key === 'genre') query.set('genre',genre);
    return `/browse.html?${query}`;
  }
  function syncBrowseLinks() {
    for (const key of ['regional','rated','genre','saved']) {
      document.querySelectorAll(`[data-browse-section="${key}"],[data-mobile-media-key="${key}"][data-mobile-media-type="all"]`).forEach(link => { link.href = browseURLFor(key); });
    }
  }

  const railRequests = new Map();
  const genreCatalogs = new Map();
  const genreArtworkQueue = [];
  let genreArtworkActive = 0;
  let genreArtworkObserver;
  let genreFan;


  function selectMediaType(key, type) {
    const config = mediaSections.find(section => section.key === key);
    if (!config || !['movie','series','all'].includes(type)) return;
    if (key === 'providers' && type === 'all') {
      window.location.assign(`/services.html?${new URLSearchParams({type:providerTab === 'series' ? 'series' : 'movie',region})}`);
      return;
    }
    mediaSelections[key] = type;
    document.querySelectorAll(`[data-mobile-media-key="${key}"]`).forEach(button => {
      if (button.tagName === 'BUTTON') button.setAttribute('aria-pressed',String(button.dataset.mobileMediaType === type));
    });
    if (config.attribute) {
      document.querySelectorAll(`[data-${config.attribute.replace(/[A-Z]/g,letter => `-${letter.toLowerCase()}`)}]`).forEach(button => {
        button.setAttribute('aria-pressed',String(button.dataset[config.attribute] === type));
      });
    }
    syncBrowseLinks();
    if (key === 'regional') loadRail('regional',() => catalog(type,'newest',{region}));
    else if (key === 'providers') { providerTab = type; loadProviderRail(); }
    else if (key === 'rated') loadRail('top-rated',() => catalog(type,'rating'),true);
    else if (key === 'genre') { genreTab = type; refreshGenreArtwork(); loadGenreRail(); }
    else renderMyList();
  }

  const mediaControlIcons = {"movie": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M7 3v18M17 3v18M3 7h4M3 12h4M3 17h4M17 7h4M17 12h4M17 17h4\"/></svg>", "series": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m8 3 4 4 4-4\"/><rect x=\"3\" y=\"7\" width=\"18\" height=\"14\" rx=\"2\"/></svg>", "all": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 17 17 7M7 7h10v10\"/></svg>"};

  function mountMobileMediaControls() {
    mediaSections.forEach(config => {
      const heading = $(`#${config.section} > .cinema-section-head`);
      if (!heading) return;
      heading.classList.add('cinema-mixed-heading');
      const tools = document.createElement('div');
      tools.className = 'cinema-mobile-media-tools';
      const toggle = document.createElement('div');
      toggle.className = 'cinema-mobile-media-toggle';
      toggle.setAttribute('role','group');
      toggle.setAttribute('aria-label',config.label);
      [['movie','Movies'],['series','TV Shows'],['all','Browse all']].forEach(([type,label]) => {
        const directoryLink = config.key === 'providers' && type === 'all';
        const collectionLink = type === 'all';
        const button = document.createElement(collectionLink ? 'a' : 'button');
        if (directoryLink) {
          button.dataset.providerDirectory = '';
          button.href = `/services.html?${new URLSearchParams({type:providerTab === 'series' ? 'series' : 'movie',region})}`;
        } else if (collectionLink) {
          button.href = browseURLFor(config.key);
        } else {
          button.type = 'button';
          button.setAttribute('aria-pressed',String(mediaSelections[config.key] === type));
          button.setAttribute('aria-controls',`rail-${config.rail}`);
        }
        button.dataset.mobileMediaKey = config.key;
        button.dataset.mobileMediaType = type;
        const mark = document.createElement('span');
        mark.className = 'cinema-control-icon';
        mark.setAttribute('aria-hidden','true');
        mark.innerHTML = mediaControlIcons[type];
        const text = document.createElement('span');
        text.textContent = label;
        if (type === 'all') {
          button.className = 'cinema-mobile-media-all';
          button.setAttribute('aria-label',config.key === 'providers' ? 'Browse all streaming services' : 'Browse this collection');
          button.append(text,mark);
          tools.append(toggle,button);
        } else {
          button.append(mark,text);
          toggle.append(button);
        }
        if (!collectionLink) button.addEventListener('click',() => selectMediaType(config.key,type));
      });
      heading.append(tools);
    });
    // Restore the existing desktop filters when leaving the phone layout.
    phoneMedia.addEventListener('change',event => {
      if (!event.matches) {
        mediaSections.forEach(config => {
          if (config.key !== 'saved' && mediaSelections[config.key] === 'all') selectMediaType(config.key,'movie');
        });
      }
      renderMyList();
    });
  }

  function showStatus(key, message) {
    const target = $(`#status-${key}`);
    if (target) target.textContent = message || '';
  }

  function setSkeletons(key, count = 5) {
    const target = $(`#rail-${key}`);
    if (!target) return;
    target.replaceChildren(...Array.from({length:count}, () => {
      const skeleton = document.createElement('div');
      skeleton.className = 'cinema-skeleton';
      skeleton.setAttribute('aria-hidden','true');
      return skeleton;
    }));
  }

  function cardFor(item, index, ranked = false, upcoming = false) {
    const name = safeName(item.name);
    const article = document.createElement('article');
    article.className = 'cinema-card cinema-poster-card card-3d';
    article.dataset.mediaType = item.type || '';
    const caption = document.createElement('div');
    caption.className = 'cinema-card-caption';
    if (ranked) {
      const rank = document.createElement('span');
      rank.className = 'cinema-rank';
      rank.textContent = `#${item.rank ?? index + 1}`;
      rank.setAttribute('aria-hidden','true');
      article.append(rank);
    }
    const art = document.createElement('a');
    art.className = 'cinema-card-art';
    art.href = watchUrl(item);
    art.setAttribute('aria-label', `More about ${name}`);
    const image = document.createElement('img');
    const frame = panelSettings.frames?.[idOf(item)];
    if (frame) {
      image.style.objectFit=frame.fit;
      image.style.objectPosition=frame.x+'% '+frame.y+'%';
      image.style.transformOrigin=image.style.objectPosition;
      image.style.transform='scale('+frame.zoom/100+')';
    }
    image.alt = `${name} artwork`;
    image.loading = 'lazy';
    image.decoding = 'async';
    const artwork = frame ? [item.backdrop, item.poster] : [item.poster, item.backdrop];
    const sources = [...new Set([panelSettings.cardArtwork?.[idOf(item)], ...artwork].filter(Boolean))];
    const showNextImage = () => {
      const source = sources.shift();
      if (source) image.src = source;
      else image.hidden = true;
    };
    image.addEventListener('error', showNextImage);
    showNextImage();
    const glare = document.createElement('span');
    glare.className = 'card-3d-glare';
    glare.setAttribute('aria-hidden','true');
    art.append(image,glare);
    {
      const play = document.createElement('a');
      play.className = 'cinema-card-play';
      play.href = item.trailer?playUrl(item):watchUrl(item);
      play.setAttribute('aria-label',(item.trailer?'Play trailer for ':'Details for ')+name);
      play.innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i>';
      if(!item.trailer)play.querySelector('i')?.classList.replace('fa-play','fa-circle-info');
      caption.append(play);
    }
    const title = document.createElement('span');
    title.className = 'cinema-card-title-in';
    title.dir = 'auto';
    title.textContent = name;
    const save = document.createElement('button');
    save.className = 'cinema-card-save';
    save.type = 'button';
    save.dataset.saveTitle = idOf(item);
    const isSaved = saved.has(idOf(item));
    save.classList.toggle('is-saved', isSaved);
    save.setAttribute('aria-pressed',String(isSaved));
    save.setAttribute('aria-label',isSaved ? `Remove ${name} from My List` : `Add ${name} to My List`);
    save.innerHTML = '<i class="fa-regular fa-bookmark" aria-hidden="true"></i>';
    const meta = document.createElement('div');
    meta.className = 'cinema-card-info';
    const releaseDate = upcoming && /^\d{4}-\d{2}-\d{2}$/.test(item.date || '')
      ? new Date(item.date + 'T00:00:00Z') : null;
    const hasReleaseDate = releaseDate && Number.isFinite(releaseDate.getTime());
    const year = document.createElement(hasReleaseDate ? 'time' : 'span');
    year.textContent = item.year || (item.type === 'series' ? 'Series' : 'Movie');
    if (hasReleaseDate) {
      year.dateTime = item.date;
      year.textContent = new Intl.DateTimeFormat(document.documentElement.lang, {
        month:'short', day:'numeric', year:'numeric', timeZone:'UTC'
      }).format(releaseDate);
    }
    meta.append(year);
    const rating = formatScore(item.rating);
    const detail = document.createElement('span');
    if (rating) {
      detail.innerHTML = '<i class="fa-solid fa-star" aria-hidden="true"></i>';
      detail.append(rating);
      const score = detail.cloneNode(true);
      score.className = 'cinema-card-rating';
      score.setAttribute('aria-hidden','true');
      art.append(score);
    } else if (item.genre) {
      detail.textContent = item.genre;
    }
    if (detail.textContent) meta.append(detail);
    caption.append(title,meta);
    article.append(art,save,caption);
    return article;
  }

  function renderRail(key, values, ranked = false) {
    const target = $(`#rail-${key}`);
    if (!target) return [];
    const unique = new Set();
    const items = (Array.isArray(values) ? values : []).filter(item => item?.id && item.name && !titleHidden(item) && !unique.has(idOf(item)) && unique.add(idOf(item))).slice(0,10);
    if (!items.length) {
      target.replaceChildren();
      showStatus(key, 'No titles are available right now. Please check back soon.');
      return items;
    }
    target.replaceChildren(...items.map((item,index) => cardFor(item,index,ranked,key === 'coming-soon')));
    showStatus(key, '');
    syncSavedButtons();
    return items;
  }

  function renderContinueWatching() {
    const history = window.olloflixContinueWatching;
    const section = $('#continue-watching');
    const rail = $('#rail-continue-watching');
    if (!history || !section || !rail) return;
    const entries = history.list().filter(item => !titleHidden(item));
    section.hidden = !entries.length;
    $('#home-profile-history').hidden = section.hidden;
    rail.replaceChildren(...entries.map((item, index) => {
      const card = document.createElement('article');
      card.className = 'cinema-card cinema-continue-card';
      const art = document.createElement('a');
      art.className = 'cinema-card-art';
      art.href = playUrl(item, true).replace('&trailer=1','');
      const episode = item.type === 'series' ? 'TV Series' : 'Movie';
      art.setAttribute('aria-label', `Open ${item.name} again · ${episode}`);
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      const sources = [...new Set([item.backdrop,item.poster].filter(Boolean))];
      const showNextImage = () => {
        const source = sources.shift();
        if (source) image.src = source;
        else image.hidden = true;
      };
      image.addEventListener('error',showNextImage);
      showNextImage();
      const title = document.createElement('span');
      title.className = 'cinema-card-title-in';
      title.textContent = item.name;
      art.append(image,title);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cinema-continue-remove';
      remove.setAttribute('aria-label',`Remove ${item.name} from Recently Viewed`);
      remove.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
      remove.addEventListener('click', () => {
        history.remove(item);
        renderContinueWatching();
        const buttons = rail.querySelectorAll('.cinema-continue-remove');
        const next = buttons[Math.min(index,buttons.length - 1)] || $('#popular-now-heading');
        if (next?.id === 'popular-now-heading') next.tabIndex = -1;
        next?.focus({preventScroll:true});
      });
      const info = document.createElement('div');
      info.className = 'cinema-card-info';
      const detail = document.createElement('span');
      detail.textContent = episode;
      const action = document.createElement('span');
      action.className = 'cinema-continue-action';
      action.textContent = 'Open again';
      info.append(detail,action);
      card.append(art,remove,info);
      return card;
    }));
  }

  function syncSavedButtons() {
    document.querySelectorAll('[data-save-title]').forEach(button => {
      const item = saved.get(button.dataset.saveTitle);
      const isSaved = Boolean(item);
      button.classList.toggle('is-saved',isSaved);
      button.setAttribute('aria-pressed',String(isSaved));
      const name = button.closest('.cinema-card')?.querySelector('.cinema-card-title-in')?.textContent || item?.name || window.cinemaTitles.get(button.dataset.saveTitle)?.name || 'title';
      button.setAttribute('aria-label',isSaved ? `Remove ${name} from My List` : `Add ${name} to My List`);
    });
  }

  function renderMyList() {
    const rail = $('#rail-my-list');
    const empty = $('#my-list-empty');
    const count = $('#my-list-count');
    if (!rail) return;
    const allItems = [...saved.values()];
    const type = phoneMedia.matches ? mediaSelections.saved : 'all';
    const items = allItems.filter(item => type === 'all' || item.type === type);
    rail.replaceChildren(...items.map((item,index) => cardFor(item,index)));
    rail.scrollLeft = 0;
    empty.hidden = items.length > 0;
    empty.textContent = allItems.length && type !== 'all'
      ? `No saved ${type === 'movie' ? 'movies' : 'TV shows'} yet. Save one with the bookmark icon.`
      : 'Save a movie or show with the bookmark icon and it will be waiting here.';
    const navigationCount = $('#saved-nav-count');
    navigationCount.textContent = String(allItems.length);
    navigationCount.hidden = !allItems.length;
    count.textContent = `${items.length} ${items.length === 1 ? 'TITLE' : 'TITLES'} SAVED`;
    syncSavedButtons();
  }

  function toggleSaved(button) {
    const key = button.dataset.saveTitle;
    const item = window.cinemaTitles.get(key);
    if (saved.has(key)) saved.delete(key);
    else if (item) saved.set(key,item);
    else return;
    try { localStorage.setItem(savedKey,JSON.stringify([...saved.values()])); } catch { /* Keep this visit usable without storage. */ }
    renderMyList();
  }
  window.cinemaTitles = new Map();

  function register(items) {
    (Array.isArray(items) ? items : []).forEach(item => {
      if (item?.id && item.name && ['movie','series'].includes(item.type)) window.cinemaTitles.set(idOf(item),item);
    });
    return items;
  }

  let heroSlideSequence = 0;
  const heroArtworkRequests = new Map();

  const localBanners = new Set(["vEfc6KRianTgAw66NXxNtHX0zap.jpg", "9P4IIMYY3HifqeruZq0ZZ9g7YUi.jpg", "subj7knTn4DeS6KS7qI66EQKe9i.jpg", "ncQ8D4j8GSuL9CzncLEXnhHDxHy.jpg"]);
  function loadHeroArtwork(item, priority = 'high') {
    const sources = [...new Set([item.backdrop,item.poster].filter(Boolean))];
    const file=item.backdrop?.split('/').pop();
    if(localBanners.has(file))sources.unshift('/assets/tmdb/t/p/w1280/'+file);
    const key = JSON.stringify(sources);
    if (heroArtworkRequests.has(key)) {
      const request = heroArtworkRequests.get(key);
      heroArtworkRequests.delete(key);
      heroArtworkRequests.set(key,request);
      return request;
    }
    const decode = async () => {
      for (const source of sources) {
        const image = new Image();
        image.alt = '';
        image.decoding = 'async';
        image.fetchPriority = priority;
        image.src = source;
        try {
          await image.decode();
          return image;
        } catch { /* Try the poster if the backdrop is unavailable. */ }
      }
      return null;
    };
    const request = decode().then(image => {
      if (!image && heroArtworkRequests.get(key) === request) heroArtworkRequests.delete(key);
      return image;
    });
    if (heroArtworkRequests.size >= 4) {
      heroArtworkRequests.delete(heroArtworkRequests.keys().next().value);
    }
    heroArtworkRequests.set(key,request);
    return request;
  }

  const heroDetailsRequests = new Map();

  function loadHeroDetails(item) {
    const key = idOf(item);
    if (heroDetailsRequests.has(key)) return heroDetailsRequests.get(key);

    const controller = new AbortController();
    const params = new URLSearchParams({type:item.type, id:String(item.id)});
    const entry = {overview:'',image:null,details:null,ready:null};
    const timeout = window.setTimeout(() => controller.abort(),8000);
    entry.details = api(`/api/title-logo?${params}&v=overview`, controller.signal)
      .then(data => {
        entry.overview = typeof data.overview === 'string' ? data.overview.trim() : '';
        return data;
      })
      .catch(() => {
        heroDetailsRequests.delete(key);
        return {};
      })
      .finally(() => window.clearTimeout(timeout));

    entry.ready = entry.details.then(async ({logo}) => {
      if (!logo) return null;
      const image = new Image();
      image.id = 'cinema-hero-logo';
      image.className = 'cinema-hero-logo';
      image.alt = '';
      image.referrerPolicy='no-referrer';
      image.src = logo;
      await image.decode();
      entry.image = image;
      return image;
    }).catch(() => null);

    heroDetailsRequests.set(key,entry);
    return entry;
  }

  const heroLayers = [...document.querySelectorAll('.cinema-hero-artwork > .cinema-hero-art')];
  const ambientArtwork = $('.cinema-ambient-art');
  let activeArtworkLayer = heroLayers.find(layer=>layer.classList.contains('is-active'))||null;
  let artworkFade = null;

  function setHeroArtwork(image) {
    if (image?.src === activeArtworkLayer?.firstElementChild?.src) return;
    if (!image) {
      artworkFade?.cancel();
      artworkFade = null;
      for (const layer of heroLayers) {
        layer.classList.remove('is-active','is-previous');
        layer.replaceChildren();
      }
      ambientArtwork.style.removeProperty('background-image');
      activeArtworkLayer = null;
      return;
    }
    const outgoing = activeArtworkLayer;
    const incoming = heroLayers.find(layer => layer !== outgoing);
    incoming.replaceChildren(image);
    outgoing?.classList.replace('is-active','is-previous');
    incoming.classList.add('is-active');
    activeArtworkLayer = incoming;

    const finish = () => {
      outgoing?.classList.remove('is-previous');
      // Update the full-page blur once, outside the foreground crossfade.
      ambientArtwork.style.backgroundImage = 'url(' + JSON.stringify(image.src) + ')';
    };
    if (!outgoing || heroMotion.matches) {
      finish();
      return;
    }
    const fade = incoming.animate(
      [{opacity:0},{opacity:1}],
      {duration:520,easing:'cubic-bezier(.33,0,.22,1)'}
    );
    artworkFade = fade;
    const settle = () => {
      if (artworkFade !== fade) return;
      artworkFade = null;
      finish();
    };
    fade.finished.then(settle,settle);
  }

  function setHeroLogo(logo) {
    const title = $('#cinema-hero-title');
    const previousLogo = $('#cinema-hero-logo');
    if (logo && logo !== previousLogo) previousLogo.replaceWith(logo);
    (logo || previousLogo).hidden = !logo;
    title.classList.toggle('is-logo-hidden', Boolean(logo));
    $('#cinema-top').classList.toggle('has-title-logo', Boolean(logo));
  }

  function makeHero(item, index, details) {
    $('#cinema-hero-kicker').textContent = `POPULAR NOW · ${item.type === 'series' ? 'TV SHOW' : 'MOVIE'} · ${item.year || new Date().getFullYear()}`;
    $('#cinema-hero-title').textContent = safeName(item.name);
    window.flixLettering($('#cinema-hero-title'),item);
    setHeroLogo(details.image);
    $('#cinema-hero-save').dataset.saveTitle = idOf(item);
    const isSaved = saved.has(idOf(item));
    $('#cinema-hero-save').classList.toggle('is-saved',isSaved);
    $('#cinema-hero-save').setAttribute('aria-pressed',String(isSaved));
    $('#cinema-hero-save').setAttribute('aria-label',isSaved ? `Remove ${safeName(item.name)} from My List` : `Add ${safeName(item.name)} to My List`);
    $('#cinema-hero-overview').textContent = item.overview || details.overview;
    const meta = $('#cinema-hero-meta');
    meta.replaceChildren();
    const stars = document.createElement('span');
    stars.className = 'cinema-hero-stars';
    stars.setAttribute('aria-label',`${Math.round((Number(item.rating) || 0) / 2)} out of 5 stars`);
    const filledStars = Math.max(0,Math.min(5,Math.round((Number(item.rating) || 0) / 2)));
    stars.innerHTML = Array.from({length:5},(_,position) => `<i class="${position < filledStars ? 'fa-solid' : 'fa-regular'} fa-star" aria-hidden="true"></i>`).join('');
    meta.append(stars);
    if (formatScore(item.rating)) {
      const rating = document.createElement('span');
      rating.className = 'cinema-hero-percent';
      rating.textContent = `${Math.round(Number(item.rating) * 10)}%`;
      meta.append(rating);
    }
    (item.genres?.length ? item.genres : [item.genre]).filter(Boolean).slice(0,2).forEach(value => {
      const genre = document.createElement('span'); genre.className = 'cinema-meta-chip'; genre.textContent = value; meta.append(genre);
    });
    const mainAction=$('#cinema-hero-play');
    mainAction.href=item.trailer?playUrl(item):watchUrl(item);
    mainAction.innerHTML=item.trailer?'<i class="fa-solid fa-play" aria-hidden="true"></i> Play trailer':'<i class="fa-solid fa-info-circle" aria-hidden="true"></i> Explore';
    mainAction.setAttribute('aria-label',(item.trailer?'Play trailer for ':'Explore ')+safeName(item.name));
    $('#cinema-hero-info').href = watchUrl(item);
    $('#cinema-hero-info').setAttribute('aria-label',`More information about ${safeName(item.name)}`);
    setHeroIndicator(index);
  }

  let heroItems = [];
  let heroIndex = 0;
  let heroProgress = null;
  let heroLiquidMotion = null;
  let heroReady = false;
  const heroDots = $('#cinema-hero-dots');
  const heroActions = $('.cinema-hero-actions');
  const heroMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function setHeroIndicator(index) {
    const previous = heroDots.querySelector('button[aria-current="true"]');
    const next = heroDots.children[index];
    const from = previous && previous !== next && !heroMotion.matches && !document.hidden
      ? previous.querySelector('.cinema-hero-indicator').getBoundingClientRect() : null;
    [...heroDots.children].forEach((button,position) => button.setAttribute('aria-current',String(position === index)));
    heroLiquidMotion?.cancel();
    if (!from) return;

    const to = next.querySelector('.cinema-hero-indicator').getBoundingClientRect();
    const start = from.left + from.width / 2 - (to.left + to.width / 2);
    const end = -to.width * .32;
    const travel = end - start;
    const stretch = Math.min(2.5,1.75 + Math.abs(travel) / 78);
    heroLiquidMotion = next.querySelector('.cinema-hero-liquid').animate([
      {transform:`translateX(${start}px) scale(.8,1.06)`,opacity:1},
      {transform:`translateX(${start + travel * .36}px) scale(${stretch},.66)`,opacity:1,offset:.25},
      {transform:`translateX(${end + Math.sign(travel) * 3}px) scale(1.12,.88)`,opacity:1,offset:.68},
      {transform:`translateX(${end}px) scale(.45,.75)`,opacity:0}
    ],{duration:420,easing:'cubic-bezier(.33,0,.3,1)'});
  }

  function stopHeroAutoplay() {
    heroProgress?.cancel();
    heroProgress = null;
  }

  function syncHeroAutoplay() {
    if (heroMotion.matches) {
      stopHeroAutoplay();
      artworkFade?.finish();
      heroLiquidMotion?.cancel();
      return;
    }
    if (document.hidden) {
      heroProgress?.pause();
      return;
    }
    if (!heroReady || heroItems.length < 2) return;
    if (heroProgress) {
      if (heroProgress.playState === 'paused') heroProgress.play();
      return;
    }
    const progress = heroDots.children[heroIndex].querySelector('.cinema-hero-progress');
    const animation = progress.animate(
      [{transform:'scaleX(0.12)'},{transform:'scaleX(1)'}],
      {duration:5000,fill:'both'}
    );
    heroProgress = animation;
    animation.finished.then(() => {
      if (heroProgress === animation) moveHero(1);
    }, () => {});
  }

  async function showHeroSlide(index) {
    stopHeroAutoplay();
    heroReady = false;
    heroIndex = index;
    const sequence = ++heroSlideSequence;
    const item = heroItems[index];
    const details = loadHeroDetails(item);
    const pendingArtwork=loadHeroArtwork(item);
    const [artwork] = await Promise.all([
      Promise.race([pendingArtwork,new Promise(resolve=>setTimeout(()=>resolve(null),3000))]),
      artworkFade?.finished.catch(() => {})
    ]);
    if (sequence !== heroSlideSequence) return;
    makeHero(item,index,details);
    setHeroArtwork(artwork);
    if(!artwork)pendingArtwork.then(image=>{
      if(image&&sequence===heroSlideSequence)setHeroArtwork(image);
    });
    if (!item.overview && !details.overview) {
      details.details.then(() => {
        if (sequence === heroSlideSequence) $('#cinema-hero-overview').textContent = details.overview;
      });
    }
    if (!details.image) {
      details.ready.then(image => {
        if (image && sequence === heroSlideSequence) setHeroLogo(image);
      });
    }
    heroActions.hidden = false;
    heroReady = true;
    if (heroItems.length > 1) {
      const next = heroItems[(index + 1) % heroItems.length];
      loadHeroArtwork(next,'low');
      loadHeroDetails(next);
    }
    syncHeroAutoplay();
  }

  function moveHero(direction, fromIndex = heroIndex) {
    if (heroItems.length < 2) return;
    const index = (fromIndex + direction + heroItems.length) % heroItems.length;
    showHeroSlide(index);
    return index;
  }

  function renderHero(items) {
    const currentTitle = $('#cinema-hero-save').dataset.saveTitle;
    heroLiquidMotion?.cancel();
    heroLiquidMotion = null;
    heroItems = items;
    heroDots.hidden = items.length < 2;
    heroDots.replaceChildren(...items.map((item,position) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label',`Show ${safeName(item.name)}`);
      button.innerHTML = '<span class="cinema-hero-indicator" aria-hidden="true"><span class="cinema-hero-progress"></span></span><span class="cinema-hero-liquid" aria-hidden="true"></span>';
      button.addEventListener('click',() => showHeroSlide(position));
      return button;
    }));
    if (items.length) {
      const index = items.findIndex(item => idOf(item) === currentTitle);
      showHeroSlide(Math.max(0,index));
      return;
    }
    ++heroSlideSequence;
    stopHeroAutoplay();
    heroReady = false;
    heroActions.hidden = true;
    delete $('#cinema-hero-save').dataset.saveTitle;
    setHeroArtwork('');
    $('#cinema-hero-logo').hidden = true;
    const title = $('#cinema-hero-title');
    title.classList.remove('is-logo-hidden');
    title.textContent = 'Your next favorite';
    $('#cinema-top').classList.remove('has-title-logo');
    $('#cinema-hero-kicker').textContent = 'POPULAR NOW';
    $('#cinema-hero-meta').replaceChildren();
    $('#cinema-hero-overview').textContent = 'Browse movies and TV shows below.';
  }

  async function loadPopularNow() {
    const items = await loadRail('popular-now',popularNow);
    if (items) renderHero(items);
  }

  async function loadTodayRankings() {
    setSkeletons('top-trending');
    try {
      const [data] = await Promise.all([
        api('/api/browse?sort=trending&type=movie&section=top-trending').catch(async () => ({results:await api('/popular-now.json?v=1')})),
        panelReady
      ]);
      const featuredIds = new Set();
      todayCatalog = (data.featuredMovies || data.results || []).filter(item => item?.id && item.name && item.type === 'movie' && !featuredIds.has(idOf(item)) && featuredIds.add(idOf(item)));
      renderRail('top-trending',register(rankToday(todayCatalog)),true);
    } catch (error) {
      await panelReady;
      todayCatalog = [];
      const ranked = rankToday(todayCatalog);
      if (ranked.length) renderRail('top-trending',register(ranked),true);
      else {
        $('#rail-top-trending')?.replaceChildren();
        showStatus('top-trending',error.message);
      }
    }
  }

  function loadTypeRankings() {
    loadRail('top-movies',() => browse('movie','trending'),true);
    loadRail('top-shows',() => browse('series','trending'),true);
  }

  async function loadRail(key, task, ranked = false) {
    const request = (railRequests.get(key) || 0) + 1;
    const type = key === 'top-movies' ? 'movie' : key === 'top-shows' ? 'series' : '';
    railRequests.set(key,request);
    const rail = $(`#rail-${key}`);
    if (rail) { rail.scrollLeft = 0; rail.setAttribute('aria-busy','true'); }
    setSkeletons(key);
    showStatus(key,'');
    try {
      const [data] = await Promise.all([task(), panelReady]);
      if (railRequests.get(key) !== request) return;
      const items = register(data.results || []);
      return renderRail(key,type ? register(rankTitles(type,items)) : items,ranked);
    } catch (error) {
      await panelReady;
      if (railRequests.get(key) !== request) return;
      const curated = type ? rankTitles(type,[]) : [];
      if (curated.length) return renderRail(key,register(curated),ranked);
      rail?.replaceChildren();
      showStatus(key,`${error.message} Try again in a moment.`);
      return [];
    } finally {
      if (railRequests.get(key) === request) rail?.setAttribute('aria-busy','false');
    }
  }

  function providerGlow(platform) {
    const key = `${platform.slug || ''} ${platform.name || ''}`.toLowerCase();
    if (key.includes('netflix')) return '229 9 20';
    if (key.includes('prime')) return '0 168 225';
    if (key.includes('hulu')) return '28 231 131';
    if (key.includes('crunchy')) return '244 117 33';
    if (key.includes('apple')) return '255 255 255';
    if (key.includes('disney')) return '25 155 236';
    if (key.includes('max')) return '140 83 255';
    if (key.includes('paramount')) return '0 117 255';
    if (key.includes('peacock')) return '244 166 35';
    if (key.includes('starz')) return '244 196 81';
    if (key.includes('amc')) return '229 9 20';
    if (key.includes('mubi')) return '91 124 250';
    if (key.includes('shudder')) return '235 64 52';
    if (key.includes('discovery')) return '137 83 255';
    if (key.includes('tubi')) return '47 118 255';
    if (key.includes('pluto')) return '139 92 246';
    return '255 255 255';
  }

  const providerWordmarkColors = new Map([
    ['apple-tv','255 255 255'], ['crunchyroll','244 117 33'], ['disney-plus','255 255 255'],
    ['hbo','255 255 255'], ['hbo-max','255 255 255'], ['hulu','28 231 131'], ['mubi','255 255 255'],
    ['netflix','229 9 20'], ['paramount-plus','255 255 255'], ['peacock','255 255 255'],
    ['pluto-tv','255 223 0'], ['prime-video','0 168 225'], ['tubi','255 255 255']
  ]);

  function createProviderMark(platform) {
    return providerFallback(platform.name);
  }

  function platformURL(slug) {
    return `/browse.html?${new URLSearchParams({platform:slug,region,type:providerTab})}`;
  }

  function mountPlatformMarquee() {
    const track = $('#cinema-platform-track');
    const group = track?.querySelector('.cinema-platform-group');
    if (!group) return;
    group.querySelectorAll('[data-wordmark]').forEach(link => {
      const color = providerWordmarkColors.get(link.dataset.wordmark);
      if (color) link.style.setProperty('--provider-glow', color);
    });
    const duplicate = group.cloneNode(true);
    duplicate.setAttribute('aria-hidden','true');
    duplicate.querySelectorAll('a').forEach(link => link.tabIndex = -1);
    track.querySelectorAll('.cinema-platform-group[aria-hidden=true]').forEach(el=>el.remove());track.append(duplicate);
    const viewport = track.parentElement;
    if ('IntersectionObserver' in window) {
      const visibility = new IntersectionObserver(([entry]) => {
        const inView = entry.intersectionRatio >= 0.2;
        viewport.classList.toggle('is-in-view', inView);
        if (inView) viewport.classList.add('has-entered');
      }, {threshold:0.2});
      visibility.observe(viewport);
    } else {
      viewport.classList.add('is-in-view');
    }
    // Manual scrolling and keyboard navigation keep the row still.
    const pause = () => viewport.classList.add('is-interacting');
    viewport.addEventListener('pointerdown',pause,{passive:true});
    viewport.addEventListener('wheel',pause,{passive:true});
  }

  let providerCounts,providerList=[];
  async function loadProviders() {
    const target = $('#cinema-providers');
    try {
      const data = await api(`/api/platforms?region=${encodeURIComponent(region)}`);
      if(!window.FLIX_TMDB_ENDPOINT)providerCounts=await api('/api/collections');
      const platforms = (data.platforms||[]).filter(x=>!providerCounts||providerCounts[x.slug]);
      providerList=platforms;
      if (!platforms.length) throw new Error('No provider availability is listed for this region.');
      const normalizedPlatforms = platforms.map(platform => ({...platform,name:platform.name === 'Apple TV' ? 'Apple TV+' : platform.name}));
      selectedProvider = normalizedPlatforms.find(item => item.slug === 'netflix') || normalizedPlatforms[0];
      target.replaceChildren(...normalizedPlatforms.map(platform => {
        const link = document.createElement('a');
        link.className = 'cinema-provider-card';
        link.style.setProperty('--provider-glow',providerWordmarkColors.get(platform.slug) || providerGlow(platform));
        link.dataset.homePlatform = platform.slug;
        link.href = platformURL(platform.slug);
        link.setAttribute('aria-label',`Browse ${platform.name}`);
        const name = document.createElement('span'); name.textContent = platform.name;
        link.append(createProviderMark(platform,true),name);
        return link;
      }));
      loadProviderRail();
    } catch (error) { $('#status-providers').textContent = error.message; }
  }

  function loadProviderRail() {
    const available=slug=>!providerCounts||!!providerCounts[slug]?.[providerTab];
    if(selectedProvider&&!available(selectedProvider.slug))selectedProvider=providerList.find(x=>available(x.slug));
    document.querySelectorAll('[data-home-platform],.cinema-marquee-logo[data-wordmark]').forEach(link => {
      const slug=link.dataset.homePlatform||link.dataset.wordmark;
      link.hidden=!available(slug);link.href=platformURL(slug);
    });
    document.querySelectorAll('#cinema-platform-track a[href]').forEach(link => {
      const slug = new URL(link.href).searchParams.get('platform');
      if (slug) link.href = platformURL(slug);
    });
    document.querySelectorAll('[data-provider-directory]').forEach(link => {
      link.href = `/services.html?${new URLSearchParams({type:providerTab === 'series' ? 'series' : 'movie',region})}`;
    });
    if (!selectedProvider) return;
    const catalogCountry = selectedProvider.catalogRegions?.[providerTab];
    $('#provider-result-kicker').textContent = `POPULAR ${providerTab === 'movie' ? 'MOVIES' : 'TV SHOWS'} ON${catalogCountry ? ` · ${catalogCountry} CATALOG` : ''}`;
    if(providerCounts)$('#provider-result-kicker').textContent='EDITORIAL COLLECTION';
    $('#provider-result-heading').textContent = selectedProvider.name;
    $('.cinema-provider-results > .cinema-section-head')?.style.setProperty('--provider-glow',providerGlow(selectedProvider));
    const resultMark = $('#provider-result-mark');
    if (resultMark) {
      resultMark.classList.toggle('cinema-provider-prime',/prime/i.test(`${selectedProvider.slug || ''} ${selectedProvider.name || ''}`));
      resultMark.style.setProperty('--provider-glow',providerGlow(selectedProvider));
      resultMark.replaceChildren(createProviderMark(selectedProvider));
    }
    $('#provider-view-all').href = platformURL(selectedProvider.slug);
    loadRail('provider-results',() => catalog(providerTab,'popular',{platform:selectedProvider.slug,region}));
  }

  function providerFallback(name) { const mark=document.createElement('span'); mark.className='cinema-provider-fallback'; mark.textContent=String(name || '?').slice(0,1); return mark; }

  function genreCatalog(type, genre) {
    const key = `${type}:${genre}`;
    if (!genreCatalogs.has(key)) {
      const pending = catalog(type,'popular',{genre}).catch(error => {
        genreCatalogs.delete(key);
        throw error;
      });
      genreCatalogs.set(key,pending);
    }
    return genreCatalogs.get(key);
  }

  function loadGenreRail() {
    syncBrowseLinks();
    $('#genre-results').hidden = false;
    $('#genre-results-heading').textContent = `${featuredGenre} · ${genreTab === 'movie' ? 'Movies' : 'TV Shows'}`;
    const type = genreTab;
    loadRail('genre-results',() => genreCatalog(type,featuredGenre));
  }

  async function fillGenreArtwork(card, type, key) {
    try {
      const data = await genreCatalog(type,card.dataset.genre);
      if (card.dataset.artworkKey !== key) return;
      const titles = Array.isArray(data.results) ? data.results : [];
      card.hidden=!titles.length;genreFan?.setItems(card,titles);
      const sources = [...new Set([
        ...titles.map(item => item.backdrop),
        ...titles.map(item => item.poster),
      ].filter(value => typeof value === 'string' && value.startsWith('https://image.tmdb.org/')))];
      const image = card.querySelector('img');
      let next = 0;
      image.onload = () => {
        if (card.dataset.artworkKey === key) card.classList.add('has-artwork');
      };
      image.onerror = () => {
        if (card.dataset.artworkKey !== key) return;
        if (next < sources.length) image.src = sources[next++];
        else { image.hidden = true; card.classList.remove('has-artwork'); }
      };
      if (sources.length) {
        image.hidden = false;
        image.src = sources[next++];
      } else {
        image.hidden = true;
        image.removeAttribute('src');
        card.classList.remove('has-artwork');
      }
    } catch {
      // The colored category and its filter remain usable without artwork.
      if (card.dataset.artworkKey === key) delete card.dataset.artworkKey;
    } finally {
      if (card.dataset.artworkKey === key || !card.dataset.artworkKey) card.setAttribute('aria-busy','false');
    }
  }

  function pumpGenreArtwork() {
    while (genreArtworkActive < 3 && genreArtworkQueue.length) {
      const task = genreArtworkQueue.shift();
      if (task.card.dataset.artworkKey !== task.key) continue;
      genreArtworkActive++;
      fillGenreArtwork(task.card,task.type,task.key).finally(() => {
        genreArtworkActive--;
        pumpGenreArtwork();
      });
    }
  }

  function queueGenreArtwork(card) {
    const type = genreTab;
    const key = `${type}:${card.dataset.genre}`;
    if (card.dataset.artworkKey === key) return;
    card.dataset.artworkKey = key;
    card.setAttribute('aria-busy','true');
    genreArtworkQueue.push({card,type,key});
    pumpGenreArtwork();
  }

  function refreshGenreArtwork() {
    genreFan?.close(true);
    document.querySelectorAll('#cinema-genre-cards .cinema-category-card').forEach(card => {
      card.hidden=false;card.href = browseURLFor('genre',card.dataset.genre);
      card.hidden = genreTab === 'series' && movieOnlyGenres.has(card.dataset.genre);
      genreFan?.setItems(card,[]);
      genreArtworkObserver?.unobserve(card);
      if (card.hidden) return;
      if (genreArtworkObserver) {
        genreArtworkObserver.observe(card);
      } else queueGenreArtwork(card);
    });
  }

  function mountGenres() {
    const target = $('#cinema-genres');
    const gallery = document.createElement('div');
    gallery.className = 'cinema-genre-gallery';
    const rail = document.createElement('div');
    rail.className = 'cinema-category-rail';
    rail.id = 'cinema-genre-cards';
    rail.setAttribute('role','group');
    rail.setAttribute('aria-label','Choose a genre from movie artwork');
    rail.tabIndex = 0;
    const arrows = [-1,1].map(direction => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `cinema-category-arrow is-${direction < 0 ? 'previous' : 'next'}`;
      button.setAttribute('aria-label',`${direction < 0 ? 'Previous' : 'Next'} categories`);
      button.setAttribute('aria-controls',rail.id);
      const icon = document.createElement('i');
      icon.className = `fa-solid fa-chevron-${direction < 0 ? 'left' : 'right'}`;
      icon.setAttribute('aria-hidden','true');
      button.append(icon);
      button.addEventListener('click',() => rail.scrollBy({left:direction * rail.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}));
      return button;
    });
    gallery.append(arrows[0],rail,arrows[1]);
    target.replaceWith(gallery);
    genreFan = window.olloflixCategoryFan?.mount({gallery,rail});
    if ('IntersectionObserver' in window) {
      genreArtworkObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          queueGenreArtwork(entry.target);
          genreArtworkObserver.unobserve(entry.target);
        });
      },{rootMargin:'180px',threshold:0});
    }
    genreList.forEach(([name,color]) => {
      const card = document.createElement('a');
      card.className = 'cinema-category-card';
      card.href = browseURLFor('genre',name);
      card.style.setProperty('--genre-glow',color);
      card.dataset.genre = name;
      const image = document.createElement('img');
      image.alt = '';
      image.decoding = 'async';
      image.hidden = true;
      const label = document.createElement('span');
      label.className = 'cinema-category-name';
      label.textContent = name;
      const badge = document.createElement('small');
      badge.className = 'cinema-category-badge';
      badge.textContent = 'Showing';
      badge.hidden = name !== featuredGenre;
      badge.setAttribute('aria-hidden','true');
      card.append(image,label,badge);
      genreFan?.register(card);
      rail.append(card);
      if (genreArtworkObserver) genreArtworkObserver.observe(card);
      else queueGenreArtwork(card);
    });
    let arrowFrame = 0;
    const updateArrows = () => {
      cancelAnimationFrame(arrowFrame);
      arrowFrame = requestAnimationFrame(() => {
        arrows[0].disabled = rail.scrollLeft <= 2;
        arrows[1].disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
      });
    };
    rail.addEventListener('scroll',updateArrows,{passive:true});
    if ('ResizeObserver' in window) new ResizeObserver(updateArrows).observe(rail);
    else window.addEventListener('resize',updateArrows,{passive:true});
    rail.addEventListener('keydown',event => {
      if (event.target !== rail || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      arrows[event.key === 'ArrowLeft' ? 0 : 1].click();
    });
    updateArrows();
  }

  function mountPosterTilt() {
    const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let activeCard = null;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;

    function clearTilt() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!activeCard) return;
      activeCard.classList.remove('is-pointer-active');
      activeCard.style.removeProperty('--tilt-x');
      activeCard.style.removeProperty('--tilt-y');
      const art = activeCard.querySelector('.cinema-card-art');
      art.style.removeProperty('--pointer-x');
      art.style.removeProperty('--pointer-y');
      activeCard = null;
    }

    $('#cinema-home').addEventListener('pointermove', event => {
      if (!motion.matches || event.pointerType !== 'mouse') return;
      const card = event.target instanceof Element ? event.target.closest('.cinema-poster-card') : null;
      if (card !== activeCard) {
        clearTilt();
        if (!card) return;
        activeCard = card;
      }
      if (!activeCard) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!activeCard?.isConnected) { clearTilt(); return; }
        const art = activeCard.querySelector('.cinema-card-art');
        const bounds = art.getBoundingClientRect();
        if (!bounds.width || !bounds.height) { clearTilt(); return; }
        const x = Math.min(1, Math.max(0,(pointerX - bounds.left) / bounds.width));
        const y = Math.min(1, Math.max(0,(pointerY - bounds.top) / bounds.height));
        art.style.setProperty('--pointer-x',`${x * 100}%`);
        art.style.setProperty('--pointer-y',`${y * 100}%`);
        activeCard.style.setProperty('--tilt-x',`${(0.5 - y) * 18}deg`);
        activeCard.style.setProperty('--tilt-y',`${(x - 0.5) * 20}deg`);
        activeCard.classList.add('is-pointer-active');
      });
    }, {passive:true});

    $('#cinema-home').addEventListener('pointerleave', clearTilt);
    window.addEventListener('blur', clearTilt);
    window.addEventListener('pagehide', clearTilt);
    motion.addEventListener('change', clearTilt);
  }

  let revealedPoster = null;
  function closePoster() {
    revealedPoster?.classList.remove('is-revealed');
    revealedPoster = null;
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closePoster();
  });
  window.addEventListener('pagehide', closePoster);

  document.addEventListener('click',event => {
    if (!(event.target instanceof Element)) return;
    const poster = event.target.closest('.cinema-poster-card');
    if (poster !== revealedPoster) closePoster();

    const touchClick = event.pointerType === 'touch' || event.pointerType === 'pen'
      || (event.detail > 0 && !event.pointerType && matchMedia('(hover: none)').matches);
    if (poster && !revealedPoster && touchClick && !event.defaultPrevented
      && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey
      && event.target.closest('.cinema-card-art')) {
      event.preventDefault();
      revealedPoster = poster;
      poster.classList.add('is-revealed');
      return;
    }

    const save=event.target.closest('[data-save-title]');
    if (save) { event.preventDefault(); event.stopPropagation(); toggleSaved(save); return; }
    const clear=event.target.closest('.cinema-clear-genre');
    if (clear) { $('#genre-results').hidden=true; $('#rail-genre-results').replaceChildren(); }
  });
  mediaSections.filter(config => config.attribute).forEach(config => {
    const attribute = config.attribute.replace(/[A-Z]/g,letter => `-${letter.toLowerCase()}`);
    document.querySelectorAll(`[data-${attribute}]`).forEach(button => {
      button.addEventListener('click',() => selectMediaType(config.key,button.dataset[config.attribute]));
    });
  });
  function mountShelfArrows() {
    document.querySelectorAll('.cinema-main .cinema-rail').forEach(rail => {
      const heading = rail.closest('.cinema-genre-results,.cinema-provider-results,.cinema-section')
        ?.querySelector('.cinema-section-head');
      if (!heading) return;
      const controls = document.createElement('div');
      controls.className = 'shelf-navigation';
      const buttons = [-1, 1].map(direction => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', direction < 0 ? 'Previous titles' : 'Next titles');
        button.setAttribute('aria-controls', rail.id);
        const icon = document.createElement('i');
        icon.className = direction < 0 ? 'fa-solid fa-chevron-left' : 'fa-solid fa-chevron-right';
        icon.setAttribute('aria-hidden', 'true');
        button.append(icon);
        button.addEventListener('click', () => rail.scrollBy({
          left: direction * rail.clientWidth * .83,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
        }));
        return button;
      });
      function update() {
        controls.hidden = rail.clientWidth < 1 || rail.scrollWidth <= rail.clientWidth + 2;
        buttons[0].disabled = rail.scrollLeft < 2;
        buttons[1].disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
      }
      controls.append(...buttons);
      heading.append(controls);
      rail.tabIndex = 0;
      if (!rail.hasAttribute('aria-labelledby') && !rail.hasAttribute('aria-label')) rail.setAttribute('aria-labelledby', heading.querySelector('h2,h3').id);
      rail.addEventListener('scroll',update,{passive:true});
      new MutationObserver(update).observe(rail,{childList:true});
      new ResizeObserver(update).observe(rail);
      update();
    });
  }

  function mountHomeHeader() {
    const header = $('.collection-home .site-header');
    const profile = $('#home-profile');
    const syncHeader = () => header.classList.toggle('is-scrolled',window.scrollY > 26);
    syncHeader();
    window.addEventListener('scroll',syncHeader,{passive:true});
    window.addEventListener('pageshow',syncHeader);
    profile.addEventListener('click',event => {
      if (event.target.closest('a')) profile.open = false;
    });
    document.addEventListener('pointerdown',event => {
      if (profile.open && !profile.contains(event.target)) profile.open = false;
    });
    document.addEventListener('keydown',event => {
      if (!profile.open || event.key !== 'Escape') return;
      profile.open = false;
      profile.querySelector('summary').focus({preventScroll:true});
    });
  }

  const allProviders = $('#providers > .cinema-section-head .cinema-section-tools > .cinema-see-all');
  if (allProviders) {
    const updateDirectoryLink = () => {
      allProviders.href = `/services.html?${new URLSearchParams({type:providerTab === 'series' ? 'series' : 'movie',region})}`;
    };
    updateDirectoryLink();
    document.querySelectorAll('[data-provider-tab]').forEach(button => button.addEventListener('click',updateDirectoryLink));
  }
  mountHomeHeader();
  mountPlatformMarquee();
  mountMobileMediaControls();
  mountShelfArrows();
  mountPosterTilt();
  syncBrowseLinks();
  mountGenres();
  renderContinueWatching();
  heroDots.addEventListener('keydown',event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const index = [...heroDots.children].indexOf(event.target);
    if (index < 0) return;
    event.preventDefault();
    const direction = event.key === 'ArrowLeft' ? -1 : 1;
    heroDots.children[moveHero(direction,index)]?.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange',syncHeroAutoplay);
  heroMotion.addEventListener('change',syncHeroAutoplay);
  panelReady.then(() => {
    renderContinueWatching();
    renderMyList();
    loadTypeRankings();
  });
  document.addEventListener('visibilitychange',refreshPanelSettings);
  window.addEventListener('focus',refreshPanelSettings);
  window.addEventListener('pageshow',event => {
    if (event.persisted) renderContinueWatching();
  });

  loadPopularNow();
  loadTodayRankings();
  loadRail('coming-soon',() => browse('movie','upcoming'));
  loadRail('top-rated',() => catalog('movie','rating'),true);
  loadRail('regional',() => catalog('movie','newest',{region}));
  loadProviders();
  loadGenreRail();
  window.addEventListener('storage',event => {
    if (event.key === window.olloflixContinueWatching?.storageKey || event.key === null) renderContinueWatching();
    if (event.key !== savedKey) return;
    try { saved.clear(); const data=JSON.parse(event.newValue || '[]'); if (Array.isArray(data)) data.forEach(item => { if (item?.id && ['movie','series'].includes(item.type)) saved.set(idOf(item),item); }); renderMyList(); }
    catch { /* Ignore an incomplete update from another tab. */ }
  });
})();
