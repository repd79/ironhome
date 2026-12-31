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
