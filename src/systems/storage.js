// Best-record storage. localStorage may be unavailable (private mode, blocked storage): never let it break the game.
const KEY = 'lantern-keeper-records-v1';

export function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

export function saveRecord(difficulty, stars, score) {
  const all = loadRecords();
  const prev = all[difficulty] || { stars: 0, score: 0 };
  const next = { stars: Math.max(prev.stars, stars), score: Math.max(prev.score, score) };
  all[difficulty] = next;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* ignore */ }
  return { ...next, newBest: score > prev.score };
}
