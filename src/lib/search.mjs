export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const STOP = new Set(['de', 'del', 'la', 'el', 'con', 'en', 'a', 'y', 'las', 'los', 'al']);
const stem = w => w.length > 4 ? w.replace(/(es|s)$/, '') : w;
const words = s => norm(s).split(/[^a-z0-9]+/).filter(w => w && !STOP.has(w)).map(stem);
/** Una letra de más, de menos o cambiada respecto al principio de la palabra. */
function typo(q, w) {
  let i = 0;
  while (i < q.length && q[i] === w[i]) i++;
  return i > 0 && [[1, 1], [1, 0], [0, 1]].some(([a, b]) => w.slice(i + b).startsWith(q.slice(i + a)));
}
/** Cada palabra buscada debe ser el principio de alguna palabra del texto: "pres banc" encuentra "press de banca". */
export function matches(text, query, loose = false) {
  const have = words(text);
  return words(query).every(q => have.some(w => w.startsWith(q) || (q.length > 3 && w.startsWith(q.replace(/(.)\1/g, '$1'))) || (loose && q.length > 4 && typo(q, w))));
}
