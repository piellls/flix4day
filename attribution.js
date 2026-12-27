(() => {
  'use strict';

  const STORAGE_KEY = 'olloflix-attribution-v1';
  const MAX_AGE = 24 * 60 * 60 * 1000;
  const origin = window.location.origin;
  const now = Date.now();
  const knownPages = new Set(['/index.html', '/browse.html', '/platform.html', '/services.html']);
  const navigationPages = new Set(['/watch.html', '/player.html', '/access.html', '/intro.html']);
  const knownSorts = new Set(['popular', 'trending', 'newest', 'rating', 'upcoming', 'now-playing', 'hidden', 'az', 'votes']);
  const knownSections = new Set(['top-trending', 'added-movies', 'new-tv', 'top-movies', 'top-shows', 'regional', 'top-rated', 'rated', 'coming-soon', 'genre', 'saved']);
  const homeSections = Object.freeze({
    'cinema-top': '',
    'top-trending': 'top-trending',
    'hero-top-trending': 'top-trending',
    'just-added-movies': 'new-movies',
    'new-tv': 'new-tv',
    'top-movies': 'top-movies',
    'top-shows': 'top-shows',
    'trending': 'trending',
    'providers': 'platforms',
    'top-rated': 'top-rated',
    'coming-soon': 'coming-soon',
    'browse-genre': 'genre',
    'my-list': 'saved',
    'platform-marquee': 'platforms'
  });

  function clean(value, limit = 100) {
    return String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, limit);
  }

  function key(value, limit = 80) {
    return clean(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-').replace(/[-_]{2,}/g, '-').replace(/^[-_]+|[-_]+$/g, '').slice(0, limit);
  }

  function pagePath(url) {
    const pathname = url.pathname.startsWith('/dist/') ? url.pathname.slice(5) : url.pathname;
    return pathname === '/' ? '/index.html' : pathname;
  }

  function sameOriginURL(value) {
    try {
      const url = new URL(String(value || ''), origin);
      return url.origin === origin && !url.username && !url.password
        && (knownPages.has(pagePath(url)) || navigationPages.has(pagePath(url))) ? url : null;
    } catch { return null; }
  }

  function nestedURLs(value) {
    const urls = [];
    let url = sameOriginURL(value);
    const seen = new Set();
    // Include the entry URL and at most three same-origin "from" handoffs.
    for (let depth = 0; url && depth <= 3 && !seen.has(url.href); depth += 1) {
      urls.push(url);
      seen.add(url.href);
      const from = url.searchParams.get('from');
      url = from ? sameOriginURL(from) : null;
    }
    return urls;
  }

  function incomingCampaign() {
    for (const url of nestedURLs(window.location.href)) {
      const source = clean(url.searchParams.get('utm_source'));
      const medium = clean(url.searchParams.get('utm_medium'));
      const campaign = clean(url.searchParams.get('utm_campaign'));
      if (source || medium || campaign) return {source, medium, campaign};
    }
    return null;
  }

  function externalReferrerHost() {
    try {
      const referrer = new URL(document.referrer);
      return ['https:', 'http:'].includes(referrer.protocol) && referrer.origin !== origin
        && !referrer.username && !referrer.password ? clean(referrer.hostname.toLowerCase()) : '';
    } catch { return ''; }
  }

  function storedCampaign() {
    try {
      const value = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
      if (!value || typeof value !== 'object' || !Number.isFinite(value.capturedAt)
        || value.capturedAt > now || now - value.capturedAt >= MAX_AGE) return null;
      return {
        source: clean(value.source) || 'direct', medium: clean(value.medium),
        campaign: clean(value.campaign), referrerHost: clean(value.referrerHost),
        tags: value.tags && typeof value.tags === 'object' ? {
          source: clean(value.tags.source), medium: clean(value.tags.medium), campaign: clean(value.tags.campaign)
        } : null,
        capturedAt: value.capturedAt
      };
    } catch { return null; }
  }

  const incoming = incomingCampaign();
  const externalHost = externalReferrerHost();
  const previous = storedCampaign();
  let attribution = previous;
  if (incoming) {
    const next = {
      source: incoming.source || externalHost || 'direct',
      medium: incoming.medium || (!incoming.source && externalHost ? 'referral' : ''),
      campaign: incoming.campaign,
      referrerHost: externalHost,
      tags: {...incoming},
      capturedAt: now
    };
    // Repeated internal handoffs of the same tags do not extend their lifetime.
    attribution = previous?.tags && incoming.source === previous.tags.source && incoming.medium === previous.tags.medium
      && incoming.campaign === previous.tags.campaign ? previous : next;
  }
  if (!attribution) {
    attribution = {source: externalHost || 'direct', medium: externalHost ? 'referral' : '', campaign: '', referrerHost: externalHost, capturedAt: now};
  }
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(attribution)); } catch { /* In-memory attribution still works on this page. */ }

  function pageContext(value) {
    const urls = nestedURLs(value || window.location.href);
    const url = urls.find(candidate => knownPages.has(pagePath(candidate))) || new URL('/index.html', origin);
    const landingPath = pagePath(url);
    const provider = ['/browse.html', '/platform.html'].includes(landingPath) ? key(url.searchParams.get('platform')) : '';
    const requestedSort = key(url.searchParams.get('sort'));
    const sort = landingPath === '/browse.html' ? knownSorts.has(requestedSort) ? requestedSort : 'popular' : '';
    let placement;
    if (landingPath === '/browse.html') {
      const section = key(url.searchParams.get('section'));
      placement = `browse-${knownSections.has(section) ? section : sort}`;
    } else if (landingPath === '/platform.html') {
      placement = provider ? `platform-${provider}` : 'platform';
    } else if (landingPath === '/services.html') {
      placement = 'services';
    } else {
      const hash = url.hash.slice(1);
      const section = Object.hasOwn(homeSections, hash) ? homeSections[hash] : '';
      placement = section ? `home-${section}` : 'home';
    }
    return {landingPath, placement: key(placement, 100), provider, sort};
  }

  window.olloflixAttribution = Object.freeze({
    getContext(from) {
      if (Date.now() - attribution.capturedAt >= MAX_AGE || attribution.capturedAt > Date.now()) {
        attribution = {source:'direct', medium:'', campaign:'', referrerHost:'', capturedAt:Date.now()};
        try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(attribution)); } catch { /* In-memory fallback. */ }
      }
      return {
        source: attribution.source,
        medium: attribution.medium,
        campaign: attribution.campaign,
        referrerHost: attribution.referrerHost,
        ...pageContext(from)
      };
    }
  });
})();
