import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PATTERNS, generate, screening } from '../src/lib/generator.mjs';
import { EQUIPMENT, PRESETS, canDo } from '../src/lib/equipment.mjs';
import { buildExercises } from '../src/lib/exercises.mjs';
import { REHAB, TRAINING, toItems } from '../src/lib/sections.mjs';
import { AVOID, DIETS, FOODS, MEALS, RECIPES, allowed, nutrients, nutritionBlock, options, serve, shoppingList, targets, weekPlan } from '../src/lib/nutrition.mjs';
import { matches } from '../src/lib/search.mjs';
import { startSession, finishSession, swapItem, applyToDay, weeklySets } from '../src/lib/session.mjs';
import { loads, lower } from '../src/lib/load.mjs';
import { GUIDES } from '../src/lib/sources.mjs';
import { weekCounts } from '../src/lib/nutrition.mjs';
import { suggest } from '../src/lib/progression.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL(`../public/${f}`, import.meta.url)));
const exercises = buildExercises(read('cat.json'), read('catalog.es.json'));

test('todas las animaciones tienen material y dificultad conocidos', () => {
  for (const e of Object.values(exercises)) assert.ok(e.difficulty && e.equipment?.length && e.equipment.every(q => q === 'Bodyweight' || EQUIPMENT[q]), `${e.key} ${e.equipment}`);
});

test('cada movimiento del generador existe en el catálogo 3D', () => {
  assert.deepEqual(Object.values(PATTERNS).flat().filter(k => !exercises[k]), []);
});

test('genera con solo lo que se tiene, en todos los niveles y días', () => {
  for (const preset of Object.values(PRESETS)) for (const days of [1, 2, 3, 4, 5]) for (const level of ['principiante', 'intermedio']) {
    const plan = generate({ exercises, owned: preset.items, days, level, minutes: 45 });
    assert.equal(plan.days.length, level === 'principiante' ? Math.min(days, 4) : days);
    for (const day of plan.days) {
      assert.ok(day.items.length >= 3, `${preset.name} ${days} ${day.name}`);
      assert.ok(day.items.every(i => canDo(exercises[i.key], preset.items)));
      assert.equal(new Set(day.items.map(i => i.key)).size, day.items.length);
    }
  }
});

test('la búsqueda tolera abreviaturas, acentos y palabras de relleno', () => {
  for (const q of ['pres banca', 'press banc', 'Préss BANCA']) assert.ok(matches('Press de banca con barra', q), q);
  assert.ok(matches('Flexiones de rodillas', 'flexion rodilla'));
  assert.ok(!matches('Press de banca', 'sentadilla'));
});

const day = { id: 'd1', name: 'A', items: [{ key: 'press_banca', sets: 3, reps: [8, 12], rest: 90 }] };

test('entrenar no toca la rutina y solo guarda lo hecho', () => {
  const copy = structuredClone(day);
  const s = startSession({ day, exercises, history: [] });
  s.items[0].sets[0].done = true;
  s.items[0].sets.push({ reps: 8, kg: '20', done: false });
  assert.deepEqual(day, copy);
  const record = finishSession(s);
  assert.equal(record.items[0].sets.length, 1);
  assert.equal(typeof record.items[0].sets[0].reps, 'number');
});

test('cambiar de ejercicio conserva las series hechas', () => {
  const s = startSession({ day, exercises, history: [] });
  s.items[0].sets[0].done = true;
  const next = swapItem(s, 0, exercises.flexiones, []);
  assert.deepEqual(next.items.map(i => [i.key, i.sets.length]), [['press_banca', 1], ['flexiones', 2]]);
  assert.equal(applyToDay(day, next).items.length, 2);
});

test('sube peso al completar el rango y baja tras un parón', () => {
  const at = days => [{ finishedAt: Date.now() - days * 86400000, items: [{ key: 'press_banca', sets: [{ reps: 12, kg: 40 }] }] }];
  assert.ok(suggest(at(2), 'press_banca', [8, 12]).kg > 40);
  assert.ok(suggest(at(45), 'press_banca', [8, 12]).kg < 40);
  assert.equal(weeklySets(at(2), exercises)[0][1], 1);
});

test('el cribado bloquea cuando toca', () => {
  assert.ok(screening({ age: 16 }));
  assert.ok(screening({ age: 30, symptoms: true }));
  assert.ok(screening({ age: 30, pregnant: true }));
  assert.equal(screening({ age: 30, active: true }), null);
});

test('cada apartado usa animaciones que existen, sin repetir dentro de una fase', () => {
  const lists = [...TRAINING.map(s => s.items), ...REHAB.flatMap(s => s.phases.map(p => p[1]))];
  for (const list of lists) {
    assert.deepEqual(list.map(i => i[0]).filter(k => !exercises[k]), []);
    assert.equal(new Set(list.map(i => i[0])).size, list.length);
  }
  for (const r of REHAB) assert.ok(r.flags.length >= 3, r.name);
});

test('recuperación: no propone peso ni subirlo', () => {
  const s = startSession({ day: { id: null, name: 'x', rehab: true, items: toItems(REHAB[2].phases[1][1]) }, exercises, history: [{ finishedAt: Date.now(), items: [{ key: 'rumano_manc', sets: [{ reps: 20, kg: 30 }] }] }] });
  assert.ok(s.items.every(i => i.hint === '' && i.sets.every(x => x.kg === '')));
});

test('alimentos: las kcal cuadran con sus macros', () => {
  for (const f of Object.values(FOODS)) { const [k, p, c, g] = f.per; assert.ok(Math.abs(k - (p * 4 + c * 4 + g * 9)) <= Math.max(18, k * 0.13), `${f.name} ${k} ${p * 4 + c * 4 + g * 9}`); }
});

test('objetivos razonables y bloqueos', () => {
  const p = { sex: 'hombre', age: 35, height: 178, weight: 80, activity: 1.6 };
  const k = Object.fromEntries(['perder', 'mantener', 'ganar', 'fondo'].map(goal => [goal, targets({ ...p, goal, endurance: 300 }).kcal]));
  assert.ok(k.perder < k.mantener && k.mantener < k.ganar && k.fondo > k.mantener);
  assert.ok(nutritionBlock({ ...p, age: 17 }) && nutritionBlock({ ...p, health: true }) && nutritionBlock({ ...p, weight: 55, goal: 'perder' }));
  assert.equal(nutritionBlock({ ...p, goal: 'perder' }), null);
});

test('semanas: respetan dieta y alergias, y se acercan a la meta', () => {
  for (const [diet] of DIETS) for (const avoid of [[], ...AVOID.map(a => [a[0]])]) for (const [sex, weight, goal] of [['mujer', 58, 'perder'], ['hombre', 85, 'ganar'], ['hombre', 70, 'fondo']]) {
    const prefs = { diet, avoid }, t = targets({ sex, weight, goal, age: 35, height: 172, activity: 1.6, endurance: 300 });
    for (const day of weekPlan(prefs, t)) {
      let kcal = 0, protein = 0;
      for (const [meal] of MEALS) {
        const r = RECIPES.find(x => x.id === day[meal]);
        if (!r) { assert.equal(options(meal, prefs).length, 0); continue; }
        assert.ok(allowed(r, prefs)); const s = serve(r, meal, t); kcal += s.kcal; protein += s.protein;
      }
      if (Object.values(day).every(Boolean)) {
        assert.ok(Math.abs(kcal / t.kcal - 1) < 0.12, `${diet} ${avoid} ${kcal}/${t.kcal}`);
        if (!avoid.length) assert.ok(protein > t.protein * 0.75, `${diet} ${avoid} ${goal} P ${protein}/${t.protein}`);
      } else assert.ok(avoid.length, `${diet} sin filtros deja huecos`);
    }
  }
});

test('la compra suma toda la semana por personas', () => {
  const t = targets({ sex: 'mujer', weight: 60, height: 165, age: 30, activity: 1.4, goal: 'mantener' }), w = weekPlan({}, t);
  const sum = l => l.flatMap(a => a[1]).reduce((n, x) => n + x[1], 0);
  assert.equal(sum(shoppingList(w, t, 2)), 2 * sum(shoppingList(w, t, 1)));
  assert.ok(nutrients({ arroz: 100 }).kcal === 354);
});

const { posturas, referencia } = JSON.parse(fs.readFileSync(new URL('./posturas.json', import.meta.url)));

test('carga: el giro coincide con el cálculo independiente de la página de articulaciones', () => {
  for (const [ex, rows] of Object.entries(referencia)) rows.forEach((R, i) => {
    const m = lower(posturas[ex][i], 75, 60), ref = n => R[n] * 75 + R[n + 1] * 60;
    [['Ma', 0], ['Mk', 2], ['Mh', 4], ['Ml', 6]].forEach(([k, n]) => assert.ok(Math.abs(m[k] - ref(n)) <= Math.max(13, Math.abs(ref(n)) * 0.1), `${ex} ${i} ${k} ${m[k]} ${ref(n)}`));
  });
});

test('carga: más peso carga más, y no se inventa donde no se puede', () => {
  const at = kg => loads(exercises.sentadilla, posturas.sentadilla, 75, kg).joints;
  assert.ok(at(100).rodilla.turn > at(20).rodilla.turn && at(100).lumbar.press[0] > at(20).lumbar.press[0]);
  assert.deepEqual(Object.keys(at(60)).sort(), ['cadera', 'lumbar', 'rodilla', 'tobillo']);
  assert.deepEqual(Object.keys(loads(exercises.press_banca, posturas.press_banca, 75, 60).joints).sort(), ['codo', 'hombro']);
  assert.ok(loads(exercises.salto_sent, posturas.sentadilla, 75, 0).why && loads(exercises.prensa, posturas.sentadilla, 75, 0).why);
  // Curl: antebrazo horizontal con 10 kg por mano; el giro del codo ronda peso x antebrazo.
  const codo = loads(exercises.curl, posturas.curl, 75, 20).joints.codo.turn;
  assert.ok(codo > 20 && codo < 40, String(codo));
});

test('comida: la semana normal cumple los topes de la AESAN', () => {
  for (const [sex, weight, goal] of [['mujer', 58, 'perder'], ['hombre', 82, 'ganar'], ['hombre', 70, 'mantener']]) {
    const t = targets({ sex, weight, goal, age: 35, height: 172, activity: 1.6 });
    for (const shift of [0, 1, 2]) { const c = weekCounts(weekPlan({}, t, shift), t); assert.ok(c.carne <= 3 && c.huevos <= 4 && c.legumbre >= 4 && c.pescado >= 3 && c.vegetal >= 400, JSON.stringify(c)); }
  }
});

test('cada guía dice a quién consultar y sus fuentes son enlaces', () => {
  for (const g of GUIDES) { assert.match(g.who, /médico/); for (const [, url, read] of g.sources) { assert.match(url, /^https:/); assert.ok(['entera', 'resumen', 'partes'].includes(read)); } }
  for (const r of REHAB) assert.ok(r.sources.length);
});

import { SKIP, weekSets } from '../src/lib/generator.mjs';
import { deloadDue, pauseSets, retest, stalled, warmups } from '../src/lib/progression.mjs';
import { afterSet, removeAt, summary, toCSV } from '../src/lib/session.mjs';
import { clock } from '../src/lib/timer.mjs';

const D = 86400000, past = (ago, kg, reps, extra = {}) => ({ id: `h${ago}`, name: 'A', startedAt: Date.now() - ago * D - 1, finishedAt: Date.now() - ago * D, items: [{ key: 'press_banca', effort: 'justo', sets: [0, 1, 2].map(() => ({ reps, kg })) }], ...extra });

test('zona que molesta y mayores de 65', () => {
  for (const preset of Object.values(PRESETS)) for (const zone of Object.keys(SKIP)) for (const d of generate({ exercises, owned: preset.items, days: 3, zones: [zone] }).days) {
    assert.ok(d.items.length >= 2, `${preset.name} ${zone}`);
    assert.ok(d.items.every(i => !SKIP[zone].includes(i.key)));
  }
  for (const list of Object.values(SKIP)) assert.ok(list.every(k => exercises[k]));
  const old = generate({ exercises, owned: PRESETS.cuerpo.items, days: 5, level: 'avanzado', minutes: 60, age: '68' });
  assert.equal(old.days.length, 3);
  assert.ok(old.days.every(d => d.items.at(-1).key === 'equilibrio' && d.items.every(i => i.sets <= 3)));
  assert.ok(screening({ age: 30, recent: true }) && !screening({ age: 30, recent: true, clearance: true }));
});

test('estancamiento, parón, descarga y serie de prueba', () => {
  assert.ok(stalled([2, 4, 6, 8].map(a => past(a, 40, 9).items[0])) && !stalled([past(2, 40, 10), past(4, 40, 9), past(6, 40, 9), past(8, 40, 9)].map(s => s.items[0])));
  assert.equal(suggest([2, 4, 6, 8].map(a => past(a, 40, 9)), 'press_banca', [8, 12]).kg, 35);
  assert.deepEqual([pauseSets(5, 3), pauseSets(20, 3), pauseSets(60, 4)], [3, 2, 2]);
  const weeks = Array.from({ length: 15 }, (_, n) => past(1 + n * 3.2, 40, 10));
  assert.ok(deloadDue(weeks, 'intermedio') && !deloadDue(weeks, 'principiante') && !deloadDue(weeks.slice(0, 5), 'intermedio'));
  assert.ok(!deloadDue([past(1, 40, 10), past(9, 36, 10, { deload: true }), ...weeks.slice(4)], 'intermedio'));
  assert.equal(suggest([past(1, 36, 12, { deload: true }), past(4, 40, 9)], 'press_banca', [8, 12]).kg, 40);
  assert.deepEqual(['no', '0', '1', '3', '5', '8'].map(l => retest(20, l).kg), [15, 17.5, 17.5, 20, 22.5, 25]);
  assert.deepEqual(warmups(100, [4, 6]).map(s => s.kg), ['50', '70', '85']);
});

test('superserie: se alterna y se descansa al acabar la vuelta', () => {
  const set = done => ({ done }), items = [{ link: true, sets: [set(true), set(false)] }, { sets: [set(false), set(false)] }, { sets: [set(false)] }];
  assert.deepEqual(afterSet(items, 0), { to: 1, rest: false });
  items[1].sets[0].done = true;
  assert.deepEqual(afterSet(items, 1), { to: 0, rest: true });
  assert.deepEqual(afterSet(items, 2), { to: 2, rest: true });
  assert.ok(!removeAt(items, 1)[0].link);
});

test('calentamiento no cuenta; resumen, hoja de cálculo y cronómetro', () => {
  const s = startSession({ day, exercises, history: [past(3, 40, 10)] });
  s.items[0].sets.unshift({ reps: 8, kg: '20', done: true, type: 'C' });
  s.items[0].sets[1] = { reps: 10, kg: '42.5', done: true };
  const r = finishSession(s);
  assert.equal(r.items[0].sets.length, 1);
  assert.deepEqual(summary(r, [past(3, 40, 10)]).rows[0], { key: 'press_banca', record: true, text: '+2,5 kg' });
  assert.match(toCSV([r], exercises), /;10;;42,5$/);
  const half = startSession({ day, exercises, history: [past(3, 40, 10)], deload: true }).items[0];
  assert.ok(half.sets.length === 2 && half.sets[0].kg === '36');
  assert.equal(clock('emom', 10, 75).show, 55);
  assert.equal(clock('tabata', 0, 31).phase, 'Descansa · 1 de 8');
  assert.ok(clock('amrap', 5, 311).over);
});

test('volumen semanal: el pecho llega al mínimo y ningún ejercicio pasa de 5 series', () => {
  const owned = Object.keys(EQUIPMENT);
  for (const [level, days, low] of [['principiante', 3, 8], ['intermedio', 4, 10], ['avanzado', 5, 14]]) {
    const plan = generate({ exercises, owned, level, days, minutes: 60 }).days;
    assert.ok(weekSets(plan, exercises, 'Pectoral') >= low, `${level} ${weekSets(plan, exercises, 'Pectoral')}`);
    assert.ok(plan.every(d => d.items.every(i => i.sets >= 2 && i.sets <= 5)));
  }
});

import { fit, stepTo, weightsFor } from '../src/lib/plates.mjs';
import { patchPlace, withPlace } from '../src/lib/places.mjs';
import { curve, oneRep, recovery } from '../src/lib/strength.mjs';
import { KINDS, circuit } from '../src/lib/circuit.mjs';
import { clockRecord } from '../src/lib/timer.mjs';

const gear = { bar: 10, plates: { 10: 2, 5: 4, 2.5: 2, 1.25: 3 }, dumbbells: [4, 6, 10], loadable: false, handle: 2 };
test('discos: solo pesos montables, con su reparto por lado', () => {
  const w = weightsFor(exercises.press_banca, gear);
  assert.deepEqual(w.get(35), [10, 2.5]);
  assert.equal(Math.max(...w.keys()), 10 + 2 * (10 + 10 + 2.5 + 1.25));
  for (const [kg, side] of w) assert.equal(kg, 10 + 2 * side.reduce((a, b) => a + b, 0));
  assert.equal(weightsFor(exercises.press_banca, { ...gear, plates: {} }), null);
  assert.deepEqual([...weightsFor(exercises.curl, gear).keys()], [4, 6, 10]);
  assert.equal(weightsFor(exercises.curl, { ...gear, loadable: true }).get(12)[0], 5);
  assert.deepEqual([fit(41.5, 40, w).kg, fit(7, 6, weightsFor(exercises.curl, gear)), fit(3, 0, weightsFor(exercises.curl, gear)).kg, stepTo(10, w, 1)], [42.5, { kg: 6, next: 10 }, 4, 12.5]);
  const up = startSession({ day, exercises, history: [past(3, 40, 12)], gear }).items[0];
  assert.equal(up.sets[0].kg, '42.5');
});

test('lugares: el activo manda y en otro sitio se busca un sustituto', () => {
  const p = patchPlace({ owned: ['Barbell'], gear: null }, {});
  const two = { ...p, place: 1, places: [...p.places, { name: 'Gym', owned: ['Dumbbell', 'Bench'], gear }] };
  assert.deepEqual(withPlace(two).owned, ['Dumbbell', 'Bench']);
  assert.deepEqual(patchPlace(two, { owned: [] }).places.map(x => x.owned), [['Barbell'], []]);
  const s = startSession({ day, exercises, history: [], owned: ['Dumbbell', 'Bench'] });
  assert.equal(s.items[0].key, 'press_banca_manc');
  assert.equal(day.items[0].key, 'press_banca');
});

test('fuerza estimada y recuperación', () => {
  assert.equal(oneRep({ kg: 90, reps: 10 }), 120);
  assert.equal(oneRep({ kg: 90, reps: 20 }), 0);
  assert.deepEqual(curve([past(1, 45, 10), past(4, 40, 10)], 'press_banca').map(p => p.rm), [53.5, 60]);
  const r = Object.fromEntries(recovery([past(1, 40, 10)], exercises));
  assert.ok(r.Pectoral > 50 && r.Pectoral < 80);
  assert.deepEqual(recovery([past(4, 40, 10)], exercises), []);
});

test('circuitos con cualquier material, y principiantes con 50 repeticiones como mucho', () => {
  for (const preset of Object.values(PRESETS)) for (const kind of Object.keys(KINDS)) for (const variant of [0, 1, 2]) {
    const d = circuit({ exercises, owned: preset.items, kind, minutes: 20, level: 'principiante', variant });
    assert.ok(d.items.length >= 3 && d.items.every(i => canDo(exercises[i.key], preset.items)), `${preset.name} ${kind}`);
    if (kind === 'crossfit') assert.ok(d.items.every(i => i.sets * i.reps[1] <= 50));
  }
  const wod = { name: 'HIIT', mode: 'hiit', minutes: 10, items: [1, 2, 3].map(n => ({ key: `k${n}`, unit: 's', reps: [30, 30] })) };
  assert.deepEqual(clockRecord(wod, { startedAt: 1, rounds: 0, elapsed: 610 }).items.map(i => i.sets.length), [4, 3, 3]);
  assert.deepEqual(clockRecord(wod, { startedAt: 1, rounds: 0, elapsed: 75 }).items.map(i => i.sets.length), [1]);
  assert.equal(clock('hiit', 10, 45).on, false);
});

test('otra combinación cambia ejercicios y respeta el material', () => {
  const o = PRESETS.basico.items, a = generate({ exercises, owned: o }), b = generate({ exercises, owned: o, variant: 1 });
  assert.notDeepEqual(a.days.map(d => d.items.map(i => i.key)), b.days.map(d => d.items.map(i => i.key)));
  assert.ok(b.days.every(d => d.items.every(i => canDo(exercises[i.key], o)) && new Set(d.items.map(i => i.key)).size === d.items.length));
});

import { matches as finds } from '../src/lib/search.mjs';
test('la búsqueda admite una errata solo cuando se le pide', () => {
  for (const q of ['sentdilla', 'sentadila', 'sentadilña', 'senttadilla']) assert.ok(finds('Sentadilla goblet', q, true), q);
  assert.equal(finds('Sentadilla goblet', 'sentdilla'), false);
  assert.equal(finds('Sentadilla goblet', 'press', true), false);
});
test('una serie sin repeticiones no cuenta como récord', () => {
  const r = { ...past(0, 612, 0), startedAt: 0 };
  assert.equal(summary(r, [past(3, 40, 10)]).rows[0].record, false);
});

import { PRODUCTS, SHOPS, SHOP_SOURCE } from '../src/lib/products.mjs';
import { FOODS as ALL } from '../src/lib/nutrition.mjs';
test('los productos de cada súper son de alimentos y tiendas que existen, y sin precios', () => {
  const ids = SHOPS.map(s => s[0]);
  assert.deepEqual(Object.keys(SHOP_SOURCE).sort(), [...ids].sort());
  for (const [food, by] of Object.entries(PRODUCTS)) {
    assert.ok(ALL[food], food);
    for (const [shop, name] of Object.entries(by)) assert.ok(ids.includes(shop) && !/€|euro/i.test(name), `${food} ${shop}`);
  }
});

import { fitTest, parseWeights } from '../src/lib/plates.mjs';
import { atPlace } from '../src/lib/session.mjs';
import { lastEntry as lastOf } from '../src/lib/progression.mjs';
test('un entreno con reloj no borra el peso recordado ni se compara con uno normal', () => {
  const clocked = { ...past(0, 0, 10), clock: true, startedAt: 0 };
  assert.equal(lastOf([clocked, past(3, 40, 10)], 'press_banca').sets[0].kg, 40);
  assert.equal(summary(clocked, [past(3, 40, 10)]).rows[0].text, '3 veces');
  assert.equal(summary({ ...past(0, 40, 10), startedAt: 0 }, [clocked]).rows[0].text, 'Primera vez');
});
test('la serie de prueba solo propone pesos montables', () => {
  const w = new Map([4, 6, 8, 10, 15].map(k => [k, null]));
  assert.deepEqual([fitTest(5, 4, w), fitTest(10, 8, w), fitTest(12, 10, w), fitTest(7, 8, w), fitTest(3, 4, w), fitTest(5, 4, null)], [4, 10, 10, 6, 4, 5]);
});
test('pesos de mancuerna escritos de varias formas', () => {
  for (const t of ['4 6 8 10', '4,6,8,10', '4, 6, 8, 10', '4;6; 8 10,']) assert.deepEqual(parseWeights(t), [4, 6, 8, 10], t);
  assert.deepEqual(parseWeights('12,5 10'), [10, 12.5]);
});
test('Hoy dice qué no se puede hacer en ese lugar', () => {
  const d = { id: 'x', items: [{ key: 'press_banca', sets: 3, reps: [8, 12] }] };
  assert.deepEqual(atPlace(d, exercises, null), { items: d.items, missing: [], changes: [] });
  const none = atPlace(d, { press_banca: exercises.press_banca }, []);
  assert.deepEqual(none, { items: [], missing: ['press_banca'], changes: [] });
});

import { stepsOf } from '../src/lib/steps.mjs';
test('todo lo que proponen las rutinas tiene pasos', () => {
  const none = Object.values(PATTERNS).flat().filter(k => !stepsOf(k));
  assert.deepEqual(none.sort(), []);
});
test('mancuernas: una o dos, y el total las cuenta', () => {
  assert.equal(exercises.goblet.pair, false);
  assert.equal(exercises.press_banca_manc.pair, true);
  assert.equal(exercises.press_banca.pair, false);
  const r = { ...past(0, 10, 10), startedAt: 0 }; r.items = [{ ...r.items[0], key: 'press_banca_manc' }];
  assert.equal(summary(r, [], exercises).volume, 600);
});
test('la recuperación guarda su fase y no cambia el peso del entreno normal', () => {
  const s = startSession({ day: { name: 'R', rehab: true, section: 'x', phase: 1, items: [{ key: 'press_banca', sets: 1, reps: [8, 12] }] }, exercises, history: [] });
  s.items[0].sets[0].done = true;
  const r = finishSession(s);
  assert.deepEqual([r.rehab, r.section, r.phase], [true, 'x', 1]);
  assert.equal(lastOf([r, past(3, 40, 10)], 'press_banca').sets[0].kg, 40);
});

import { easeRoutine } from '../src/lib/session.mjs';
test('la molestia de hoy cambia el entreno, no la rutina', () => {
  const d = { id: 'x', name: 'A', items: [{ key: 'press_hombro', sets: 3, reps: [8, 12], rest: 90 }, { key: 'press_banca', sets: 3, reps: [8, 12], rest: 90, link: true }, { key: 'laterales', sets: 2, reps: [12, 15], rest: 60 }, { key: 'remo', sets: 3, reps: [8, 12], rest: 90 }] };
  const have = PRESETS.todo.items, s = startSession({ day: d, exercises, history: [], zones: ['hombro'], have });
  assert.ok(s.items.every(i => !SKIP.hombro.includes(i.key)));
  assert.deepEqual(s.items.map(i => i.key), ['press_banca_manc', 'remo']);
  assert.equal(s.items[0].link, false);
  assert.match(s.items[0].note, /por la molestia/);
  assert.deepEqual(applyToDay(d, s).items.map(i => i.key).sort(), d.items.map(i => i.key).sort());
});
test('una molestia crónica nueva adapta toda la rutina, con cualquier zona y material', () => {
  for (const zone of Object.keys(SKIP)) for (const preset of Object.values(PRESETS)) {
    const plan = generate({ exercises, owned: preset.items, days: 3 });
    const e = easeRoutine(plan.days, exercises, [zone], { have: preset.items, goal: 'musculo', level: 'principiante' });
    for (const x of e.days.flatMap(y => y.items)) {
      assert.ok(!SKIP[zone].includes(x.key) && canDo(exercises[x.key], preset.items) && !x.was && !x.note, `${zone} ${x.key}`);
      assert.equal(x.unit === 's', ['plancha', 'plancha_lateral', 'sent_pared'].includes(x.key), x.key);
    }
  }
});

import { lasts } from '../src/lib/generator.mjs';
import { firstWeight } from '../src/lib/progression.mjs';
import { packs, weekProtein } from '../src/lib/nutrition.mjs';
test('con molestia de rodilla no sale ninguna sentadilla, zancada ni salto', () => {
  for (const preset of Object.values(PRESETS)) for (const level of ['principiante', 'avanzado']) {
    const plan = generate({ exercises, owned: preset.items, days: 3, level, zones: ['rodilla'] });
    for (const i of plan.days.flatMap(d => d.items)) assert.ok(!/sentadilla|zancada|salto|prensa/i.test(exercises[i.key].name), i.key);
  }
});
test('la rutina cabe en el tiempo pedido y los días de pierna no son iguales', () => {
  for (const goal of ['musculo', 'fuerza', 'salud', 'grasa']) for (const minutes of [20, 30, 45, 60]) for (const days of [2, 3, 5]) {
    const plan = generate({ exercises, owned: PRESETS.todo.items, goal, level: 'avanzado', days, minutes });
    for (const d of plan.days) assert.ok(lasts(d.items) <= minutes * 1.1 || d.items.length === 3, `${goal} ${minutes} ${d.name} ${lasts(d.items)}`);
  }
  const p = generate({ exercises, owned: PRESETS.todo.items, goal: 'fuerza', level: 'avanzado', days: 5, minutes: 60 }), [a, b] = [p.days[2], p.days[4]].map(d => d.items.map(i => i.key));
  assert.ok(a.filter(k => b.includes(k)).length <= 1);
});
test('el primer peso sale de la marca, y sube con el nivel si no la hay', () => {
  const marks = { empujeH: { kg: 80, reps: 5 } }, reps = [4, 6];
  const kg = firstWeight(exercises.press_banca, false, { level: 'avanzado', marks, reps });
  assert.ok(kg >= 65 && kg <= 80);
  assert.ok(firstWeight(exercises.press_banca, true, { level: 'avanzado', marks, reps }) < kg);
  assert.ok(firstWeight(exercises.press_banca, false, { level: 'avanzado' }) > firstWeight(exercises.press_banca, false));
});
test('con cualquier dieta y una alergia hay receta para cada comida', () => {
  for (const [diet] of DIETS) for (const [a] of AVOID) for (const [m] of MEALS) assert.ok(options(m, { diet, avoid: [a] }).length, `${diet} ${a} ${m}`);
  for (const [m] of MEALS) assert.ok(options(m, { diet: 'vegana', avoid: ['gluten', 'soja'] }).length > 1, m);
  assert.deepEqual([packs('garbanzo', 850).text, packs('huevo', 220).text, packs('pollo', 300)], ['3 botes', '1 docena', null]);
});

test('lo añadido entra en el plan, ajusta el día y sale de la compra', async () => {
  const { dayPlan, monday, productError, productDoubt, shoppingList, targets, weekPlan, weekProtein } = await import('../src/lib/nutrition.mjs');
  const p = { sex: 'hombre', age: 40, height: 175, weight: 75, activity: 1.6, goal: 'mantener', diet: 'todo', avoid: [] };
  const goal = targets(p), week = weekPlan(p, goal), pasta = { per: [106, 3.7, 19.9, 1.2], g: 300, meal: 'comida', day: 0 };
  const plain = dayPlan(week[0], goal), instead = dayPlan(week[0], goal, [{ ...pasta, instead: true }]), also = dayPlan(week[0], goal, [{ ...pasta, instead: false }]);
  assert.equal(plain.scale, 1);
  assert.equal(instead.meals.find(m => m.meal === 'comida').s, null);
  assert.ok(instead.scale > 1 && also.scale < 1 && also.scale >= 0.75);
  assert.ok(Math.abs(instead.total.kcal - goal.kcal) < goal.kcal * 0.12);
  assert.ok(Math.abs(also.total.kcal - goal.kcal) < goal.kcal * 0.12);
  assert.equal(dayPlan(week[0], goal, [{ ...pasta, g: 3000, instead: false }]).scale, 0.75);
  assert.notDeepEqual(shoppingList(week, goal, 1, [{ ...pasta, instead: true }]), shoppingList(week, goal));
  assert.ok(weekProtein(week, goal, [{ ...pasta, g: 1000, per: [100, 25, 0, 0], instead: false }]) > weekProtein(week, goal));
  assert.equal(monday(new Date(2026, 11, 31)), monday(new Date(2027, 0, 3)));
  assert.notEqual(monday(new Date(2027, 0, 3)), monday(new Date(2027, 0, 4)));
  assert.equal(productError({ name: 'x', per: [100, 5, 10, 4] }), null);
  assert.ok(productError({ name: 'x', per: [1500, 5, 10, 4] }));
  assert.ok(productError({ name: 'x', per: [100, '', 10, 4] }));
  assert.ok(productDoubt([400, 5, 10, 4]) && !productDoubt([96, 5, 10, 4]));
});

test('los alimentos tienen valores posibles y nombres únicos', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = async f => JSON.parse(await readFile(new URL(`../public/${f}.json`, import.meta.url)));
  const a = await read('alimentos'), b = await read('supermercado');
  assert.ok(a.length > 180 && b.length > 1000);
  for (const per of [...a.map(x => x[4]), ...b.map(x => x[3])]) assert.ok(per.length === 4 && per.every(v => v >= 0) && per[0] <= 900 && per[1] + per[2] + per[3] <= 102, String(per));
  assert.equal(new Set(a.map(x => x[1])).size, a.length);
  assert.equal(new Set(b.map(x => x[0] + x[1])).size, b.length);
});

test('la etiqueta leída con la cámara da los valores por 100 g', async () => {
  const { readLabel } = await import('../src/lib/label.mjs');
  const cases = JSON.parse(fs.readFileSync(new URL('./etiquetas.json', import.meta.url)));
  assert.ok(cases.length >= 5);
  for (const { name, per, words } of cases) { const r = readLabel(words); assert.deepEqual(r.per, per, name); assert.ok(r.fits && r.sure, name); }
  assert.equal(readLabel([]), null);
  assert.equal(readLabel([['Hola', 0, 0, 50, 0, 20], ['mundo', 60, 0, 120, 0, 20]]).found, 0);
});

test('marcar frutos secos quita también el cacahuete, y se puede devolver', async () => {
  const { toggleAvoid } = await import('../src/lib/nutrition.mjs');
  const both = toggleAvoid([], 'frutos');
  assert.deepEqual(both, ['frutos', 'cacahuete']);
  assert.ok(RECIPES.filter(r => allowed(r, { avoid: both })).every(r => !('cacahuete' in r.items) && !('nueces' in r.items)));
  assert.deepEqual(toggleAvoid(both, 'cacahuete'), ['frutos']);
  assert.deepEqual(toggleAvoid(both, 'nada'), []);
});

test('a quien come de todo no le toca comida vegana de sustitución si hay otra cosa', () => {
  for (const goal of ['perder', 'ganar', 'mantener']) for (const avoid of [[], ['frutos', 'cacahuete']]) {
    const p = { sex: 'mujer', age: 58, height: 160, weight: 71, activity: 1.4, goal, diet: 'todo', avoid }, week = weekPlan(p, targets(p));
    const odd = week.flatMap(d => Object.values(d)).filter(id => ['tofu', 'texturizada', 'protguis'].some(f => f in RECIPES.find(r => r.id === id).items));
    assert.ok(odd.length <= 1, `${goal}: ${odd}`);
  }
});

test('un producto sin foto enseña un envase acorde, y la imagen existe', async () => {
  const { packOf } = await import('../src/lib/pack.mjs');
  for (const [name, pack] of [['Yogur de avena', 'tarro'], ['Galletas con leche', 'caja'], ['Leche entera', 'botella'], ['Ensalada de mi madre', 'plato'], ['Nueces', 'bolsa'], ['', 'bolsa'], [undefined, 'bolsa'], ['Lasaña', 'caja'], ['Infusión', 'caja'], ['Queso de leche cruda', 'bolsa'], ['Atún claro en aceite de oliva', 'bolsa']]) assert.equal(packOf(name), pack, name);
  for (const p of ['bolsa', 'caja', 'tarro', 'botella', 'plato']) assert.ok(fs.existsSync(new URL(`../public/producto/${p}.webp`, import.meta.url)), p);
  assert.ok(read('supermercado.json').every(x => !/&\w+;/.test(x[1] + x[2])));
});

test('todo el material tiene su imagen y su modelo 3D', async () => {
  const { EQUIPMENT, imageOf } = await import('../src/lib/equipment.mjs');
  const src = fs.readFileSync(new URL('../modelos/aparatos.py', import.meta.url), 'utf8');
  for (const k of Object.keys(EQUIPMENT)) { assert.ok(fs.existsSync(new URL(`../public/equipo/${imageOf(k)}-on.webp`, import.meta.url)), k); assert.ok(src.includes(`def ${imageOf(k)}()`), k); }
});
