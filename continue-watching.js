(() => {
  'use strict';

  const storageKey = 'olloflix-continue-watching-v1';
  const maximumEntries = 12;

  function safeArtwork(value) {
    if (typeof value !== 'string' || !value || value.length > 2048) return '';
    try {
      const url = new URL(value, location.origin);
      return !url.username && !url.password && (url.protocol === 'https:' || url.origin === location.origin)
        ? url.href : '';
    } catch {
      return '';
    }
  }

  function normalize(entry) {
    if (!entry || !['movie', 'series'].includes(entry.type)) return null;
    const id = String(entry.id || '');
    if (!/^[1-9]\d{0,11}$/.test(id)) return null;
    const name = String(entry.name || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 180);
    const updatedAt = Number(entry.updatedAt);
    if (!name || !Number.isFinite(updatedAt) || updatedAt <= 0) return null;

    const normalized = {
      id, name, type: entry.type, updatedAt,
      poster: safeArtwork(entry.poster), backdrop: safeArtwork(entry.backdrop)
    };
    if (entry.type === 'series') {
      const season = Number(entry.season);
      const episode = Number(entry.episode);
      if (!Number.isInteger(season) || season < 0 || season > 10000 ||
          !Number.isInteger(episode) || episode < 1 || episode > 999999) return null;
      normalized.season = season;
      normalized.episode = episode;
    }
    return normalized;
  }

  const keyFor = entry => `${entry.type}:${entry.id}`;

  function list() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(data)) return [];
      return data.map(normalize).filter(Boolean)
        .sort((a, b) => b.updatedAt - a.updatedAt).slice(0, maximumEntries);
    } catch {
      return [];
    }
  }

  function save(entries) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries.slice(0, maximumEntries)));
    } catch { /* A browser can disable local viewing history. */ }
  }

  window.olloflixContinueWatching = Object.freeze({
    storageKey,
    list,
    record(entry) {
      const title = normalize({ ...entry, updatedAt: Date.now() });
      if (!title) return;
      save([title, ...list().filter(other => keyFor(other) !== keyFor(title))]);
    },
    remove(entry) {
      save(list().filter(other => keyFor(other) !== keyFor(entry)));
    }
  });
})();
