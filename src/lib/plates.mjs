// Pesos que se pueden montar con lo que hay en casa. Todo en kg.
export const SIZES = [25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5];
export const GEAR = { bar: 20, plates: {}, dumbbells: [], loadable: false, handle: 2 };
const clean = n => Math.round(n * 1000) / 1000;

/** Peso total -> discos de un lado. pairs: cuántos discos de cada tamaño caben por lado. */
function combos(base, plates, share) {
  let all = new Map([[0, []]]);
  for (const size of SIZES) {
    const most = Math.min(6, Math.floor((plates?.[size] ?? 0) / share));
    if (!most) continue;
    const next = new Map(all);
    for (const [sum, list] of all) for (let n = 1; n <= most; n++) {
      const s = clean(sum + n * size), l = [...list, ...Array(n).fill(size)];
      if (s <= 200 && (!next.has(s) || next.get(s).length > l.length)) next.set(s, l);
    }
    all = next;
  }
  return new Map([...all].map(([s, l]) => [clean(base + 2 * s), l]).sort((a, b) => a[0] - b[0]));
}

/** Pesos posibles para un ejercicio, o null si no se han indicado. En mancuernas, cada una. */
export function weightsFor(ex, gear) {
  if (!gear) return null;
  const some = Object.values(gear.plates ?? {}).some(Boolean);
  if (ex.equipment.includes('Barbell')) return some ? combos(gear.bar, gear.plates, 2) : null;
  if (ex.equipment.includes('Dumbbell')) {
    const fixed = (gear.dumbbells ?? []).map(k => [k, null]);
    const built = gear.loadable && some ? [...combos(gear.handle, gear.plates, ex.pair === false ? 2 : 4)] : [];
    const all = new Map([...built, ...fixed].sort((a, b) => a[0] - b[0]));
    return all.size ? all : null;
  }
  return null;
}

/** Acerca el peso propuesto a uno montable. last: el de la vez anterior, si lo hay. */
export function fit(kg, last, weights) {
  if (!weights || kg === '') return { kg };
  const list = [...weights.keys()], near = l => l.reduce((a, b) => (Math.abs(b - kg) < Math.abs(a - kg) ? b : a));
  if (last && kg > last) {
    const above = list.filter(w => w > last);
    if (!above.length) return { kg: last, reason: 'Es el peso máximo que puedes montar: suma repeticiones.' };
    const to = near(above);
    return (to - last) / last > 0.1001 ? { kg: last, next: to } : { kg: to };
  }
  const below = list.filter(w => w <= kg);
  return { kg: below.length ? below.at(-1) : list[0] };
}

export const stepTo = (kg, weights, by) => { const list = [...weights.keys()]; return by > 0 ? list.find(w => w > kg) ?? kg : list.filter(w => w < kg).at(-1) ?? kg; };

/** Tras la serie de prueba: el peso montable en la dirección pedida, sin pasarse del salto propuesto. */
export function fitTest(kg, was, weights) {
  if (!weights || kg === was) return kg;
  const list = [...weights.keys()];
  if (kg < was) return list.filter(w => w <= kg).at(-1) ?? Math.min(was, list[0]);
  return list.filter(w => w > was && w <= kg + was * 0.05).at(-1) ?? was;
}

/** «4 6 8», «4, 6, 8» o «4,6,8»; con una sola coma se entiende como decimal. */
export const parseWeights = text => [...new Set(text.split(/[\s;]+/).flatMap(t => { const x = t.replace(/^,+|,+$/g, ''); return x.split(',').length > 2 ? x.split(',') : [x.replace(',', '.')]; }).map(Number).filter(x => x > 0 && x <= 100))].sort((a, b) => a - b);
