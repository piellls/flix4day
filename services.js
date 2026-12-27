(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const params = new URLSearchParams(location.search);
  let type = params.get('type') === 'series' ? 'series' : 'movie';
  const finder = $('#services-search');
  const popular = $('#popular-services-grid');
  const all = $('#all-services-grid');
  const retry = $('#services-retry');
  const message = $('#services-message');
  let services = [];
  let loading = false;
  let controller;
  finder.value = (params.get('q') || '').slice(0,160);
  const normalized = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim();
  const buttons = [...document.querySelectorAll('[data-service-type]')];

  function syncURL() {
    const url = new URL(location.href);
    url.searchParams.set('type',type);
    url.searchParams.set('region','GLOBAL');
    const query = finder.value.trim();
    if (query) url.searchParams.set('q',query); else url.searchParams.delete('q');
    history.replaceState(null,'',`${url.pathname}${url.search}${url.hash}`);
  }
  function serviceGlow(service) {
    const name = normalized(service.name);
    if (name.includes('netflix')) return '229 9 20';
    if (name.includes('prime') || name.includes('amazon')) return '0 168 225';
    if (name.includes('disney')) return '25 132 240';
    if (name.includes('hulu')) return '28 231 131';
    if (name.includes('crunchy')) return '244 117 33';
    if (name.includes('paramount')) return '0 99 255';
    if (name.includes('max') || name.includes('mubi')) return '92 92 255';
    if (name.includes('shudder') || name.includes('sun nxt')) return '231 45 74';
    if (name.includes('plex') || name.includes('justwatch')) return '233 185 58';
    return '232 232 232';
  }
  function serviceURL(service) {
    return `/platform.html?${new URLSearchParams({platform:service.slug,region:'GLOBAL',collection:type})}`;
  }
  function logoFor(service, eager = false) {
    const holder = document.createElement('span');
    holder.className = 'service-logo';
    const fallback = document.createElement('span');
    fallback.className = 'service-logo-fallback';
    fallback.textContent = service.name.split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase();
    holder.append(fallback);
    if (typeof service.logo === 'string' && service.logo.startsWith('https://image.tmdb.org/')) {
      const image = document.createElement('img');
      image.alt = '';
      image.loading = eager ? 'eager' : 'lazy';
      image.decoding = 'async';
      image.addEventListener('load',() => { fallback.hidden = true; });
      image.addEventListener('error',() => { image.hidden = true; fallback.hidden = false; });
      image.src = service.logo;
      holder.append(image);
    }
    return holder;
  }
  function cardFor(service, featured, index) {
    const link = document.createElement('a');
    link.className = featured ? 'service-popular-card' : 'service-logo-card';
    link.href = serviceURL(service);
    link.style.setProperty('--service-glow',serviceGlow(service));
    const name = document.createElement('span');
    name.className = 'service-name';
    name.textContent = service.name;
    link.append(logoFor(service,featured && index < 4),name);
    if (featured) {
      const arrow = document.createElement('i');
      arrow.className = 'fa-solid fa-arrow-right';
      arrow.setAttribute('aria-hidden','true');
      link.append(arrow);
    }
    return link;
  }
  function popularity(service) {
    // Put familiar services first, then follow TMDB display priority.
    const name = normalized(service.name);
    const favorites = [
      /^netflix$/,/^justwatch tv$/,/^(?:amazon )?prime video$/,
      /^apple tv(?: plus|\+)?$/,/^disney(?: plus|\+)$/,/^sun nxt$/,/^plex$/,/^hulu$/,
    ];
    const featured = favorites.findIndex(pattern => pattern.test(name));
    if (featured >= 0 && !(featured === 3 && service.id !== 350)) return featured;
    return 100 + (Number.isFinite(Number(service.priority?.[type])) ? Number(service.priority[type]) : 99999);
  }
  function render() {
    const query = normalized(finder.value);
    const titles = services.filter(service => service.types.includes(type));
    const matches = titles.filter(service => normalized(service.name).includes(query));
    buttons.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.serviceType === type)));
    $('#services-summary').textContent = `Browse what’s popular on ${titles.length.toLocaleString()} streaming services.`;
    $('#services-count').textContent = `${matches.length.toLocaleString()} ${matches.length === 1 ? 'service' : 'services'}`;
    $('#all-services-heading').textContent = query ? 'Search results' : 'All services';
    $('#services-empty').hidden = matches.length > 0 || loading;
    $('#popular-services').hidden = Boolean(query) || titles.length === 0;
    all.replaceChildren(...matches.map((service,index) => cardFor(service,false,index)));
    popular.replaceChildren(...[...titles].sort((a,b) => popularity(a) - popularity(b) || a.name.localeCompare(b.name)).slice(0,8).map((service,index) => cardFor(service,true,index)));
  }
  async function loadServices() {
    if (loading) return;
    loading = true;
    retry.hidden = true;
    $('#services-feedback').hidden = false;
    message.textContent = 'Loading streaming services…';
    all.setAttribute('aria-busy','true'); popular.setAttribute('aria-busy','true');
    buttons.forEach(button => { button.disabled = true; });
    controller?.abort();
    controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),20000);
    try {
      const response = await fetch(window.olloflixLocalizedURL ? window.olloflixLocalizedURL('/api/services') : '/api/services',{signal:controller.signal,credentials:'same-origin',headers:{Accept:'application/json'}});
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error || 'Streaming services could not be loaded.');
      services = (Array.isArray(data.services) ? data.services : []).filter(service => /^tmdb-[1-9]\d*$/.test(service.slug) && typeof service.name === 'string' && Array.isArray(service.types));
      if (!services.length) throw new Error('No streaming services are available right now.');
      $('#services-feedback').hidden = true;
      loading = false;
      render();
    } catch (error) {
      message.textContent = error.name === 'AbortError' ? 'Services took too long to load. Please try again.' : error.message;
      retry.hidden = false;
      $('#services-empty').hidden = true;
    } finally {
      clearTimeout(timeout);
      loading = false;
      buttons.forEach(button => { button.disabled = false; });
      all.setAttribute('aria-busy','false'); popular.setAttribute('aria-busy','false');
    }
  }
  finder.addEventListener('input',() => { if (!services.length) return; render(); syncURL(); });
  buttons.forEach(button => button.addEventListener('click',() => {
    if (type === button.dataset.serviceType) return;
    type = button.dataset.serviceType;
    render(); syncURL();
  }));
  retry.addEventListener('click',loadServices);
  const focusFinder = () => { finder.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); finder.focus({preventScroll:true}); };
  $('#search-toggle')?.setAttribute('aria-label','Find a streaming service');
  $('#search-toggle')?.setAttribute('aria-controls','services-search');
  $('#search-toggle')?.removeAttribute('aria-expanded');
  $('#search-toggle')?.addEventListener('click',focusFinder);
  $('#services-bottom-search')?.addEventListener('click',focusFinder);
  document.querySelectorAll('.site-header a[href^="#"]').forEach(link => { link.href = `/index.html${link.getAttribute('href')}`; });
  document.querySelectorAll('.site-header a[href="/index.html#providers"]').forEach(link => { link.href = '/services.html'; link.setAttribute('aria-current','page'); });
  window.addEventListener('popstate',() => {
    const current = new URLSearchParams(location.search);
    type = current.get('type') === 'series' ? 'series' : 'movie';
    finder.value = (current.get('q') || '').slice(0,160);
    if (services.length) render();
  });
  window.addEventListener('pagehide',() => controller?.abort(),{once:true});
  buttons.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.serviceType === type)));
  syncURL();
  loadServices();
})();
