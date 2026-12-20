'use strict';

const headlines = [
  ['Which AI Service Could You', 'Sell First', 'To Local Businesses?'],
  ['Discover What', 'JARVIS Can Build', 'That Local Businesses Would Pay You For']
];

// Keep the same visitor in one arm. Explicit review links never send events.
function chooseHeadline(params, sample) {
  const forced = params.get('h');
  if (sample && /^[12]$/.test(forced)) return Number(forced);
  const opening = params.get('o');
  if (sample && /^[56]$/.test(opening)) return Number(opening) - 4;
  const key = 'jarvis-fit-vs-demand-v1';
  const pick = Math.random() < 0.5 ? 1 : 2;
  if (sample) return pick;
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[name];
      const saved = storage.getItem(key);
      if (saved === '1' || saved === '2') return Number(saved);
      storage.setItem(key, String(pick));
      return pick;
    } catch {}
  }
  return pick;
}
