(() => {
  'use strict';
  if (document.body.dataset.page !== 'watch') return;
  const $ = selector => document.querySelector(selector);
  const page = $('#detail-view');
  const castGrid = $('#cast-grid');
  let title = null;
  const node = (tag, className = '', value = '') => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value) element.textContent = String(value);
    return element;
  };
  const icon = className => {
    const element = node('i', className);
    element.setAttribute('aria-hidden', 'true');
    return element;
  };
  const imageURL = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; }
    catch { return ''; }
  };
  const runtime = value => {
    const minutes = Math.round(Number(value) || 0);
    return minutes > 0 ? [Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)}h` : '', minutes % 60 ? `${minutes % 60}m` : ''].filter(Boolean).join(' ') : '';
  };
  const uniqueTitles = values => {
    const seen = new Set();
    return (Array.isArray(values) ? values : []).filter(item => {
      const id = Number(item?.id);
      if (!Number.isSafeInteger(id) || id < 1 || !item.name || !['movie','series'].includes(item.type)) return false;
      const key = `${item.type}:${id}`;
      if (seen.has(key) || key === `${title.type}:${Number(title.id)}`) return false;
      seen.add(key);
      return true;
    });
  };

  function avatar(person) {
    const wrap = node('span', 'watch-avatar');
    const fallback = icon('fa-regular fa-user');
    wrap.append(fallback);
    const source = imageURL(person.profile);
    if (source) {
      const image = node('img');
      image.src = source;
      image.alt = '';
      image.loading = 'lazy';
      fallback.hidden = true;
      image.addEventListener('error', () => { image.remove(); fallback.hidden = false; }, {once:true});
      wrap.append(image);
    }
    return wrap;
  }

  function personRow(person, role = '') {
    const portrait = node('button', 'watch-person');
    portrait.type = 'button';
    portrait.setAttribute('aria-label', [person.name, role].filter(Boolean).join(' · '));
    portrait.setAttribute('aria-pressed', 'false');
    const copy = node('span', 'watch-person-copy');
    copy.setAttribute('aria-hidden', 'true');
    const name = node('strong', '', person.name);
    name.dir = 'auto';
    copy.append(name);
    if (role) {
      const description = node('span', '', role);
      description.dir = 'auto';
      copy.append(description);
    }
    portrait.append(avatar(person), copy);
    portrait.addEventListener('blur', () => portrait.setAttribute('aria-pressed', 'false'));
    return portrait;
  }

  function renderRating(data) {
    const target = $('#detail-meta');
    target.replaceChildren();
    const rating = Number(data.rating) || 0;
    if (rating > 0) {
      const stars = node('span', 'watch-stars');
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', `${rating.toFixed(1)} out of 10`);
      for (let index = 0; index < 5; index++) stars.append(icon(`${index < Math.round(rating / 2) ? 'fa-solid' : 'fa-regular'} fa-star`));
      target.append(stars, node('span', 'watch-rating-percent', `${Math.round(rating * 10)}%`));
      if (data.voteCount > 0) target.append(node('span', 'watch-rating-votes', `(${Number(data.voteCount).toLocaleString('en-US')})`));
    }
    if (/^tt\d+$/.test(data.imdbId || '')) {
      const imdb = node('a', 'watch-imdb', 'IMDb');
      imdb.href = `https://www.imdb.com/title/${data.imdbId}/`;
      imdb.target = '_blank'; imdb.rel = 'noopener noreferrer';
      imdb.setAttribute('aria-label', `View ${data.name} on IMDb`);
      target.append(imdb);
    }
    (data.genres?.length ? data.genres : [data.genre]).filter(Boolean).slice(0,3).forEach(genre => target.append(node('span', 'watch-genre', genre)));
    target.hidden = !target.childElementCount;
  }

  function renderPeople(data) {
    const cast = (Array.isArray(data.cast) ? data.cast : []).filter(person => person?.name);
    const crew = (Array.isArray(data.crew) ? data.crew : []).filter(person => person?.name && person.job);
    const credits = [
      ...cast.map(person => personRow(person,person.character)),
      ...crew.map(person => personRow(person,person.job))
    ];
    castGrid.replaceChildren(...credits);
    castGrid.scrollLeft = 0;
    castGrid.hidden = !credits.length;
    const count = $('#watch-cast-count');
    count.textContent = `${credits.length} CREDITED`;
    count.hidden = !credits.length;
    $('#cast-section').hidden = !credits.length && !data.previewDetailsIncomplete;
  }

  castGrid.addEventListener('click', event => {
    const portrait = event.target.closest('.watch-person');
    if (!portrait || event.pointerType === 'mouse') return;
    const open = portrait.getAttribute('aria-pressed') === 'false';
    castGrid.querySelector('.watch-person[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    portrait.setAttribute('aria-pressed', String(open));
  });

  function posterCard(item, position = 0) {
    const card = node('a','watch-poster-card');
    const params = new URLSearchParams({type:item.type,id:String(item.id),from:new URLSearchParams(location.search).get('from') || '/index.html'});
    card.href = `/watch.html?${params}`;
    card.setAttribute('aria-label',`${position ? `Step ${position}: ` : ''}View ${item.name}${item.year ? `, ${item.year}` : ''}`);
    const art = node('span','watch-poster-art');
    const source = imageURL(item.poster);
    if (source) {
      const image = node('img'); image.src = source; image.alt = `${item.name} poster`; image.loading = 'lazy';
      image.addEventListener('error', () => { image.hidden = true; }, {once:true});
      art.append(image);
    }
    if (position) {
      const marker = node('span','watch-position',position);
      marker.setAttribute('aria-hidden', 'true');
      art.append(marker);
    }
    if (item.rating > 0) {
      const rating = node('span','watch-poster-rating');
      rating.append(icon('fa-solid fa-star'),document.createTextNode(Number(item.rating).toFixed(1)));
      art.append(rating);
    }
    const overlay = node('span','watch-poster-overlay');
    overlay.setAttribute('aria-hidden','true');
    overlay.append(icon('fa-solid fa-play'),node('strong','',item.name),node('span','',[item.year,item.rating > 0 ? `★ ${Number(item.rating).toFixed(1)}` : ''].filter(Boolean).join(' · ')));
    art.append(overlay);
    card.append(art,node('strong','',item.name),node('small','',[item.year,item.type === 'series' ? 'SERIES' : 'FILM'].filter(Boolean).join(' · ')));
    return card;
  }

  function renderRecommendations(data) {
    const recommended = uniqueTitles(data.recommendations || data.similar);
    const related = uniqueTitles(data.related);
    const first = (related.length ? related : recommended.slice(0,10)).slice(0,20);
    $('#similar-grid').replaceChildren(...first.map(item => posterCard(item)));
    $('#similar-section').hidden = !first.length;
  }

  function renderWatchOrder(order) {
    const section = $('#watch-order-section');
    const row = $('#watch-order-grid');
    const source = $('#watch-order-source');
    const items = Array.isArray(order?.items) ? order.items : [];
    const currentIndex = items.findIndex(item => item?.type === title.type && Number(item.id) === Number(title.id));
    const candidates = Array.isArray(order?.prerequisites) ? order.prerequisites : items.slice(0,Math.max(0,currentIndex));
    const earlier = uniqueTitles(candidates);
    row.replaceChildren(...earlier.map((item,index) => posterCard(item,index + 1)));
    row.scrollLeft = 0;
    section.hidden = !earlier.length;
    source.hidden = true;
    source.removeAttribute('href');
    if (!earlier.length) return;

    $('#watch-order-description').textContent = order.description || `Start with these titles before watching ${title.name}.`;
    try {
      const url = new URL(order.sourceUrl);
      if (url.protocol === 'https:' && [
        'www.starwars.com', 'starwars.com', 'www.aboutamazon.com', 'aboutamazon.com',
        'thewaltdisneycompany.com', 'www.themoviedb.org'
      ].includes(url.hostname)) {
        source.href = url.href;
        source.hidden = false;
      }
    } catch { /* Viewing orders do not require an external source link. */ }
  }

  function updateReadMore() {
    const overview = $('#detail-overview');
    $('#watch-read-more').hidden = !overview.classList.contains('is-expanded') && overview.scrollHeight <= overview.clientHeight + 2;
  }

  function render(data) {
    title = data;
    const artwork = imageURL(data.backdrop || data.poster);
    page.style.setProperty('--watch-background',artwork ? `url("${artwork}")` : 'none');
    $('#detail-back span').textContent = 'FLIX4DAY';
    $('#detail-kicker').textContent = [data.type === 'series' ? 'TV SHOW' : 'MOVIE',data.year,runtime(data.runtime),data.certification].filter(Boolean).join(' · ');
    $('.header-brand .logo').href = '/index.html';
    $('.profile-link').href = '/index.html#my-list';
    $('#detail-overview').classList.remove('is-expanded');
    $('#watch-read-more').textContent = 'Read More';
    $('#watch-read-more').setAttribute('aria-expanded','false');
    $('#watch-action-status').textContent = '';
    document.querySelectorAll('[data-watch-nav]').forEach(link => {
      if (link.dataset.watchNav === data.type) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
    });
    renderRating(data); renderPeople(data); renderRecommendations(data);
    renderWatchOrder(data.watchOrder);
    requestAnimationFrame(updateReadMore);
  }

  document.addEventListener('cinema:detail-ready',event => render(event.detail));
  document.addEventListener('cinema:watch-order-ready',event => {
    if (title) renderWatchOrder(event.detail);
  });
  $('#watch-read-more').addEventListener('click',() => {
    const expanded = $('#detail-overview').classList.toggle('is-expanded');
    $('#watch-read-more').textContent = expanded ? 'Read Less' : 'Read More';
    $('#watch-read-more').setAttribute('aria-expanded',String(expanded));
  });
  $('#watch-share').addEventListener('click',async () => {
    if (!title) return;
    const share = {title:`${title.name} — Flix4day`,url:location.href};
    try {
      if (navigator.share) { await navigator.share(share); return; }
      await navigator.clipboard.writeText(share.url);
      $('#watch-action-status').textContent = 'Link copied.';
    } catch (error) {
      if (error.name === 'AbortError') return;
      const link = node('a','','Open this title’s link'); link.href = share.url;
      $('#watch-action-status').replaceChildren(document.createTextNode('Copy the page address to share. '),link);
    }
  });
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(updateReadMore).observe($('#detail-overview'));
  }
  document.querySelectorAll('button[data-episode-view]').forEach(button => {
    button.addEventListener('click',() => {
      const view = button.dataset.episodeView;
      if (!['carousel','grid','list'].includes(view)) return;
      $('#episodes-section').dataset.episodeView = view;
      document.querySelectorAll('button[data-episode-view]').forEach(control => {
        control.setAttribute('aria-pressed',String(control === button));
      });
      document.dispatchEvent(new CustomEvent('cinema:episode-layout'));
    });
  });
})();
