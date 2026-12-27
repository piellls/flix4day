(function () {
  'use strict';

  // Compare catalog titles without altering their displayed names. Candidate
  // searches stay bounded; short or ambiguous input is never rewritten.
  const normalize = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase();
  const tokens = value => [...String(value || '').matchAll(/[\p{L}\p{N}]+/gu)].map(match => ({
    key:normalize(match[0]),start:match.index,end:match.index + match[0].length,
  }));
  const keyOf = value => tokens(value).map(token => token.key).join('');
  const articles = new Set(['the','a','an']);
  function queryTokens(query) {
    const values = tokens(query);
    if (values.length > 1 && articles.has(values[0].key)) values.shift();
    return values;
  }
  function windows(title, count) {
    const values = tokens(title).slice(0,24);
    const result = [];
    for (let start = 0; start < values.length; start++) {
      if (articles.has(values[start].key)) continue;
      for (let size = 1; size <= Math.min(count + 2,6,values.length - start); size++) {
        const group = values.slice(start,start + size);
        result.push({key:group.map(token => token.key).join(''),words:group.map(token => token.key),label:title.slice(group[0].start,group.at(-1).end)});
      }
    }
    return result;
  }
  function editDistance(left, right) {
    const rows = Array.from({length:left.length + 1},() => new Uint16Array(right.length + 1));
    for (let i = 0; i <= left.length; i++) rows[i][0] = i;
    for (let j = 0; j <= right.length; j++) rows[0][j] = j;
    for (let i = 1; i <= left.length; i++) {
      for (let j = 1; j <= right.length; j++) {
        rows[i][j] = Math.min(rows[i - 1][j] + 1,rows[i][j - 1] + 1,rows[i - 1][j - 1] + Number(left[i - 1] !== right[j - 1]));
        if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
          rows[i][j] = Math.min(rows[i][j],rows[i - 2][j - 2] + 1);
        }
      }
    }
    return rows[left.length][right.length];
  }
  function canCorrectSearch(query) {
    const values = queryTokens(query);
    const length = values.map(token => token.key).join('').length;
    return length >= 5 && length <= 80 && values.length <= 6 && values.some(token => /\p{L}/u.test(token.key));
  }
  function hasUnchangedSearchMatch(query, titles) {
    const values = queryTokens(query);
    const key = values.map(token => token.key).join('');
    return Boolean(key) && titles.some(title => windows(String(title.name || ''),values.length).some(window => window.key.startsWith(key)));
  }
  function chooseSearchCorrection(query, titles) {
    if (!canCorrectSearch(query) || hasUnchangedSearchMatch(query,titles)) return '';
    const words = queryTokens(query).map(token => token.key);
    const key = words.join('');
    const numbers = key.replace(/\D/g,'');
    const ranked = new Map();
    for (const title of titles.slice(0,180)) {
      for (const window of windows(String(title.name || ''),words.length)) {
        if (window.key.replace(/\D/g,'') !== numbers || Math.abs(window.key.length - key.length) > 2) continue;
        const distance = editDistance(key,window.key);
        const similarity = 1 - distance / Math.max(key.length,window.key.length);
        const sharedWord = words.some(word => word.length >= 3 && window.words.includes(word));
        if (distance < 1 || distance > 2 || similarity < .78 || (distance > 1 && !sharedWord)) continue;
        const score = similarity + (sharedWord ? .025 : 0);
        const previous = ranked.get(window.key);
        if (!previous || score > previous.score) ranked.set(window.key,{label:window.label,score});
      }
    }
    const candidates = [...ranked.values()].sort((a,b) => b.score - a.score);
    if (!candidates.length || (candidates[1] && candidates[0].score - candidates[1].score < .045)) return '';
    return candidates[0].label;
  }
  function correctionLookups(query) {
    if (!canCorrectSearch(query)) return [];
    const ignored = new Set(['the','a','an','of','and','to','in','on']);
    const words = [...new Set(queryTokens(query).map(token => token.key))]
      .filter(word => word.length >= 3 && /\p{L}/u.test(word) && !ignored.has(word))
      .sort((a,b) => b.length - a.length);
    if (!words.length) return [];
    const queries = words.length > 1 ? words.slice(0,2) : [];
    const longest = words[0];
    queries.push(longest.slice(0,Math.max(3,Math.floor(longest.length * .72))));
    if (words.length === 1 && longest.length >= 7) queries.push(longest.slice(0,Math.max(3,Math.floor(longest.length * .5))));
    return [...new Set(queries)].filter(value => keyOf(value) !== keyOf(query)).slice(0,3);
  }

  const searchCorrection = { canCorrectSearch, hasUnchangedSearchMatch, chooseSearchCorrection, correctionLookups };
  if (typeof module === 'object' && module.exports) module.exports = searchCorrection;
  else window.olloflixSearchCorrection = searchCorrection;
})();
