/** Saca los valores por 100 g de las palabras leídas en una etiqueta: [texto, x1, y1, x2, y2, alto]. */
const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const NAMES = [
  ['kcal', /energ|kcal|calor/],
  ['p', /protei/],
  ['c', /hidrat|carbohid|carbon|glucid/],
  ['f', /gras[ao]|lipid|gordura|\bfat\b/],
];
const SUB = /satur|azucar|acucar|sugar|almidon|poliol|fibra|\bsal\b|sodio|insatur/; // «de las cuales…» no es el total

/** Une «12 , 5», cambia la O por 0 y devuelve los números de una fila con su sitio y lo que llevan detrás. */
function numbers(row) {
  let text = '';
  const at = [];
  for (const w of row) {
    for (let i = 0; i < w.s.length; i++) at[text.length + i] = w.x1 + (w.x2 - w.x1) * ((i + 0.5) / w.s.length);
    text += w.s; at[text.length] = w.x2; text += ' ';
  }
  const fixed = text.replace(/[o](?=\s?[.,]\s?\d)|(?<=\d[.,]?)[o](?![a-z])/g, '0').replace(/[l|](?=[.,]?\d)/g, '1');
  return [...fixed.matchAll(/(?<![\d.,a-z])(\d{1,4})(?:(?:\s?[.,]\s?|\s[.,])(\d{1,2}))?(?!\d)\s*(kj|kcal|mg|ml|g|%)?/g)].map(m => {
    const end = m.index + m[1].length;
    return { v: Number(m[1] + (m[2] ? `.${m[2]}` : '')), dec: m[2] ?? '', unit: m[3] ?? '', x: ((at[m.index] ?? 0) + (at[end - 1] ?? 0)) / 2, i: m.index };
  });
}

/** Pone las palabras en filas, enderezando con una inclinación «a» y una curva «b» (envases redondos). */
function rowsOf(words, a, b, mid) {
  const flat = (x, y) => y - a * (x - mid) - b * (x - mid) ** 2;
  const list = words.map(([t, x1, y1, x2, y2, h]) => { const y = flat((x1 + x2) / 2, (y1 + y2) / 2); return { s: plain(t), x1, x2, y, h }; }).sort((p, q) => p.x1 - q.x1);
  // Cada palabra sigue a la última de su fila.
  const rows = [];
  for (const w of list) {
    let best = null, gap = Infinity;
    for (const r of rows) { const d = Math.abs(r.at(-1).y - w.y); if (d < 0.55 * Math.min(r.at(-1).h, w.h) && d < gap) { gap = d; best = r; } }
    if (best) best.push(w); else rows.push([w]);
  }
  return rows.sort((a, b) => a[0].y - b[0].y);
}

const near = (list, x) => (x == null ? list[0] : list.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)));

const energy = ([, p, c, f]) => 4 * p + 4 * c + 9 * f;
const fits = per => per.every(v => v != null) && Math.abs(energy(per) - per[0]) <= Math.max(12, per[0] * 0.08); // la fibra y el redondeo mueven un poco

/** Prueba varias inclinaciones y curvas, y se queda con la lectura completa que cuadra con sus calorías y menos fuerza la foto. */
export function readLabel(words) {
  if (!words?.length) return null;
  const xs = words.flatMap(w => [w[1], w[3]]), left = Math.min(...xs), wide = Math.max(...xs) - left || 1, mid = left + wide / 2;
  const long = words.filter(w => w[0].length > 4), base = long.length ? median(long.map(w => (w[4] - w[2]) / (w[3] - w[1] || 1))) : 0;
  let best = null;
  for (let i = -12; i <= 12; i++) for (let j = -6; j <= 6; j++) {
    const got = attempt(words, base + i * 0.01, (j * 0.012 * 4) / wide, mid), missing = 4 - got.found;
    const cost = missing * 3 + (missing ? 0 : fits(got.per) ? 5 * Math.abs(energy(got.per) - got.per[0]) / Math.max(50, got.per[0]) : 1.5 + Math.min(1, Math.abs(energy(got.per) - got.per[0]) / (got.per[0] || 1))) + got.odd + Math.abs(i) * 0.05 + Math.abs(j) * 0.05;
    if (!best || cost < best.cost) best = { ...got, cost };
  }
  return { per: best.per, found: best.found, sure: best.sure, fits: fits(best.per) && !best.far };
}

function attempt(words, a, b, mid) {
  const rows = rowsOf(words, a, b, mid).map(r => ({ text: r.map(w => w.s).join(' '), nums: numbers(r), y: median(r.map(w => w.y)), h: median(r.map(w => w.h)), x1: r[0].x1 }));
  // Columna «por 100 g». La ración puede ir antes o después.
  let column = null;
  for (const r of rows) for (const n of r.nums) if (n.v === 100 && !n.dec && n.unit !== '%' && column == null) column = n.x;
  const got = { kcal: null, p: null, c: null, f: null }, extra = {};
  let kj = null, far = 0;
  const wide = Math.max(...words.map(w => w[3])) - Math.min(...words.map(w => w[1]));
  const pick = list => { const n = near(list, column); if (column != null && Math.abs(n.x - column) > 0.1 * wide) far++; return n; }; // un número lejos de la columna será de la ración
  const running = rows.some(r => NAMES.filter(([, re]) => re.test(r.text)).length > 1); // en una tabla cada nombre va en su fila
  const usable = r => r.nums.filter(n => n.unit !== '%' && n.unit !== 'mg');
  rows.forEach((r, i) => {
    const key = NAMES.find(([, re]) => re.test(r.text))?.[0];
    if (!key) return;
    if (key === 'kcal') {
      for (const q of [r, rows[i + 1], rows[i - 1]]) {
        if (!q || (q !== r && (SUB.test(q.text) || NAMES.slice(1).some(([, re]) => re.test(q.text))))) continue;
        const k = q.nums.filter(n => n.unit === 'kcal'), j = q.nums.filter(n => n.unit === 'kj');
        if (k.length && got.kcal == null) got.kcal = pick(k).v;
        if (j.length && kj == null) kj = near(j, column).v;
      }
      return;
    }
    const first = r.text.search(NAMES.find(n => n[0] === key)[1]), sub = r.text.search(SUB);
    if (running || got[key] != null || (sub >= 0 && sub < first)) return;
    const list = usable(r).filter(n => n.i > first && (sub < 0 || n.i < sub));
    if (!list.length) return;
    const n = pick(list);
    if (n.v > 100) return;
    got[key] = n.v;
    if (!n.unit && n.dec.length === 2 && n.dec.endsWith('9')) extra[key] = Number(String(n.v).slice(0, -1)); // «3,5 g» leído como «3,59»
    else if (!n.unit && !n.dec && n.v > 9 && n.v % 10 === 9) extra[key] = Math.floor(n.v / 10); // «12 g» leído como «129» no pasa de 100; «1 g» como «19», sí
  });
  // Texto seguido («grasas 12 g, hidratos 30 g…»): se busca en el orden en que lo da el lector.
  const flat = words.map(w => plain(w[0])).join(' ').replace(/(\d)\s?[.,]\s?(\d)/g, '$1.$2');
  if (running) {
    for (const [key, re] of NAMES.slice(1)) {
      if (got[key] != null) continue;
      const m = flat.match(new RegExp(`(?:${re.source})[a-z]*(?: de carbono)?[^\\d%]{0,12}?(\\d{1,3}(?:\\.\\d{1,2})?)\\s?g`));
      if (m && !SUB.test(m[0]) && Number(m[1]) <= 100) got[key] = Number(m[1]);
    }
  }
  if (got.kcal == null && (running || flat.match(/kcal/g)?.length === 1)) { const m = flat.match(/(\d{1,3})(?:\.\d)?\s?kcal/); if (m) got.kcal = Number(m[1]); }
  if (kj == null && running) { const m = flat.match(/(\d{1,4})\s?kj/); if (m) kj = Number(m[1]); }
  if (got.kcal == null && kj) got.kcal = Math.round(kj / 4.184);
  // La g leída como 9: se corrige solo si así cuadran las calorías.
  if (got.kcal != null && got.p != null && got.c != null && got.f != null) {
    const off = g => Math.abs(4 * g.p + 4 * g.c + 9 * g.f - g.kcal);
    for (const k of Object.keys(extra)) { const alt = { ...got, [k]: extra[k] }; if (off(alt) < off(got) - 4) got[k] = extra[k]; }
  }
  // «De las cuales» nunca puede ser más que el total, y cada nombre de la tabla debería tener su número.
  const part = re => { const r = rows.find(q => re.test(q.text) && usable(q).length); return r ? near(usable(r), column).v : 0; };
  const odd = far + (got.f != null && part(/satur/) > got.f) + (got.c != null && part(/azucar|acucar/) > got.c) + 0.4 * rows.filter(r => /satur|azucar|protei|hidrat|gras|\bsal\b/.test(r.text) && !r.nums.length).length;
  const per = [got.kcal, got.p, got.c, got.f];
  return { far, odd, per, found: per.filter(v => v != null).length, sure: column != null };
}
