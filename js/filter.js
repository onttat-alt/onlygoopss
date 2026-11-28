// Slur filter for the guestbook. The list is base64'd so it isn't sitting
// in plain text in a public repo; add plain-text words to EXTRA.
const SlurFilter = (() => {
  const EXTRA = [];
  // words that would otherwise trip the loose matching
  const ALLOW = new Set(['niger', 'scunthorpe', 'spice', 'spicy', 'cocoon', 'raccoon', 'tycoon', 'paprika']);

  // A leading * means "also match with spaces/punctuation stripped" (n.i.g...).
  // Only used for long words; doing it for short ones causes false positives.
  const LIST = ["Km5pZ2dlcg==", "Km5pZ2dlcnM=", "Km5pZ2dh", "Km5pZ2dhcw==", "bmlnZ3Vo", "KnNhbmRuaWdnZXI=", "KmZhZ2dvdA==", "KmZhZ2dvdHM=", "ZmFn", "ZmFncw==", "ZmFnZ3k=", "ZHlrZQ==", "ZHlrZXM=", "KnRyYW5ueQ==", "KnRyYW5uaWVz", "c2hlbWFsZQ==", "c2hlbWFsZXM=", "cmV0YXJk", "cmV0YXJkcw==", "cmV0YXJkZWQ=", "dGFyZA==", "dGFyZHM=", "c3BpYw==", "c3BpY3M=", "c3BpY2s=", "KndldGJhY2s=", "KndldGJhY2tz", "Y2hpbms=", "Y2hpbmtz", "Z29vaw==", "Z29va3M=", "a2lrZQ==", "a2lrZXM=", "a3lrZQ==", "aGVlYg==", "Y29vbg==", "Y29vbnM=", "KmppZ2Fib28=", "KnBvcmNobW9ua2V5", "YmVhbmVy", "YmVhbmVycw==", "KnJhZ2hlYWQ=", "KnJhZ2hlYWRz", "KnRvd2VsaGVhZA==", "KnRvd2VsaGVhZHM=", "cGFraQ==", "cGFraXM=", "d29w", "d29wcw==", "Km5lZ3JvaWQ=", "Z29sbGl3b2c=", "emlwcGVyaGVhZA==", "KmNhbWVsam9ja2V5", "bW9uZ29sb2lk"]
    .map(atob)
    .concat(EXTRA)
    .map((w) => ({ word: w.replace(/^\*/, ''), squash: w.startsWith('*') }));

  const LEET = { 0: 'o', 1: 'i', '!': 'i', '|': 'i', 3: 'e', 4: 'a', '@': 'a', 5: 's', $: 's', 7: 't', '+': 't', 8: 'b', 9: 'g', 6: 'g', 2: 'z', '(': 'c', '<': 'c' };

  const dedupe = (s) => s.replace(/(.)\1+/g, '$1');

  function normalize(text) {
    return text
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[­​-‍⁠﻿]/g, '')
      .toLowerCase()
      .replace(/[0-9!|@$+(<]/g, (c) => LEET[c] ?? c)
      .replace(/(.)\1{2,}/g, '$1$1');
  }

  function words(text) {
    const parts = text.split(/[^a-z]+/).filter(Boolean);
    // rejoin spelled-out runs like "f a g" / "k.i.k.e"
    const joined = [];
    let run = '';
    for (const p of [...parts, '']) {
      if (p.length === 1) { run += p; continue; }
      if (run.length > 1) joined.push(run);
      run = '';
    }
    return [...parts, ...joined];
  }

  return {
    test(text) {
      const norm = normalize(String(text));
      const tokens = words(norm).filter((t) => !ALLOW.has(t));
      const exact = new Set(tokens);
      const loose = new Set(tokens.map(dedupe));
      const squashed = norm.replace(/[^a-z]/g, '');

      return LIST.some(({ word, squash }) =>
        exact.has(word)
        || (loose.has(dedupe(word)) && !ALLOW.has(dedupe(word)))
        || (squash && squashed.includes(word)));
    },
  };
})();
