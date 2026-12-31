import React, { useState } from 'react';
import { BookOpen, Copy, CalendarDays, RefreshCw, Search, ShoppingCart, Plus, Shuffle, SlidersHorizontal, Sparkles, Trash2 } from 'lucide-react';
import { Chips, NumInput, Page, Sheet, useUI } from '../ui.jsx';
import Foods, { FoodIcon, MEAL_ICONS } from './Foods.jsx';
import { PRODUCTS, SHOPS, SHOP_SOURCE } from '../lib/products.mjs';
import { AVOID, toggleAvoid, DIETS, FOODS, GOALS, MEALS, RECIPES, allowed, amount, dayPlan, extraNutrients, monday, nutrients, nutritionBlock, options, packs, portion, serve, shoppingList, targets, weekCounts, weekPlan, weekProtein } from '../lib/nutrition.mjs';

const MealIcon = ({ meal }) => { const Icon = MEAL_ICONS[meal]; return <i className="badge"><Icon /></i>; };
const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const recipe = id => RECIPES.find(r => r.id === id);
const LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const today = () => (new Date().getDay() + 6) % 7;
const EMPTY = { goal: 'mantener', sex: '', age: '', height: '', weight: '', activity: 1.4, endurance: 180, diet: 'todo', avoid: null, health: false };

function Setup({ initial, known, onDone, onClose }) {
  const [p, setP] = useState({ ...EMPTY, ...initial, age: known?.age || initial?.age || '', weight: known?.weight || initial?.weight || '' });
  const told = Boolean(known?.pregnant || known?.condition);
  const set = patch => setP(old => ({ ...old, ...patch }));
  const metres = Number(p.height), avoid = p.avoid ?? []; // null: aún no ha contestado
  // 1,60 son 160 cm.
  const num = { ...p, avoid, age: Number(p.age), height: metres >= 1.2 && metres <= 2.3 ? Math.round(metres * 100) : metres, weight: Number(p.weight), health: p.health || told };
  const lack = !p.sex ? 'Elige mujer o hombre: cambia el cálculo de calorías.' : !(num.age >= 1 && num.age <= 110) ? 'Escribe tu edad.' : !(num.height >= 120 && num.height <= 230) ? 'Escribe tu altura en centímetros, por ejemplo 165.'
    : !(num.weight >= 30 && num.weight <= 300) ? 'Escribe tu peso en kilos.' : p.avoid === null ? 'Di si tienes alguna alergia, o marca «Nada, puedo con todo».' : '';
  const valid = !lack;
  const block = valid ? nutritionBlock(num) : null;
  const hope = valid && !block ? (t => [weekProtein(weekPlan(num, t), t), t.protein])(targets(num)) : null;
  const gaps = MEALS.filter(([m]) => !options(m, num).length).map(m => m[1].toLowerCase());
  return (
    <Page title="Mi plan de comidas" onClose={onClose}>
      <main>
        <h3>Objetivo</h3><Chips wrap label="Objetivo" value={p.goal} onChange={goal => set({ goal })} options={GOALS} />
        {p.goal === 'fondo' && <label className="field">Minutos de resistencia a la semana<NumInput value={p.endurance} min={0} max={2000} onChange={endurance => set({ endurance })} /></label>}
        <h3>Sobre ti</h3>
        <Chips label="Sexo para el cálculo" value={p.sex} onChange={sex => set({ sex })} options={[['mujer', 'Mujer'], ['hombre', 'Hombre']]} />
        <div className="nums three">{[['age', 'Edad'], ['height', 'Altura (cm)'], ['weight', 'Peso (kg)']].map(([k, t]) => (
          <label key={k}>{t}<input inputMode="decimal" value={p[k]} onChange={e => set({ [k]: e.target.value.replace(',', '.').replace(/[^\d.]/g, '') })} /></label>
        ))}</div>
        <h3>Tu día a día{p.goal === 'fondo' ? ', sin contar la resistencia' : ', con tus entrenos'}</h3>
        <Chips wrap label="Actividad" value={p.activity} onChange={activity => set({ activity })} options={[[1.4, 'Sentado'], [1.6, 'Algo activo'], [1.8, 'Muy activo']]} />
        <h3>Cómo comes</h3><Chips wrap label="Dieta" value={p.diet} onChange={diet => set({ diet })} options={DIETS} />
        <h3>No puedo tomar</h3>
        <Chips wrap label="Evitar" value={p.avoid === null ? [] : avoid.length ? avoid : ['nada']} onChange={v => set({ avoid: toggleAvoid(avoid, v) })} options={[['nada', 'Nada, puedo con todo'], ...AVOID]} />
        {avoid.includes('frutos') && <p className={avoid.includes('cacahuete') ? 'muted' : 'warn'}>{avoid.includes('cacahuete') ? 'Quitamos también el cacahuete, por prudencia. Si puedes tomarlo, tócalo para dejarlo.' : 'Ojo: así puede salir cacahuete en tus recetas.'}</p>}
        {avoid.length > 0 && <p className="muted">Filtra por ingredientes. Si tienes alergia o celiaquía, comprueba siempre la etiqueta y las trazas.</p>}
        <label className="check"><input type="checkbox" checked={p.health || told} disabled={told} onChange={e => set({ health: e.target.checked })} />Estoy embarazada o dando el pecho, tengo diabetes, enfermedad del riñón o del hígado, o tengo o he tenido un trastorno alimentario</label>
        {told && <p className="muted">Está marcada por lo que respondiste en «Mis días, material y objetivo».</p>}
        {block && <p className="warn">{block}</p>}
        {gaps.length > 0 && <p className="warn">Con esos filtros no hay recetas de: {gaps.join(', ')}. Ese hueco quedará vacío.</p>}
      </main>
      <footer className="foot">{lack && <p className="muted">{lack}</p>}
        {hope && hope[0] < hope[1] * 0.8 && <p className="warn">Con esos filtros la semana se queda en unos {hope[0]} g de proteína al día, y la meta son {hope[1]} g. Puedes crearla, pero te conviene ajustarla con un dietista-nutricionista.</p>}<button className="primary" disabled={!valid || Boolean(block)} onClick={() => onDone(num)}>{initial ? 'Guardar y rehacer la semana' : 'Crear mi semana'}</button></footer>
    </Page>
  );
}

function Recipe({ r, items, onClose, onSwap }) {
  const n = nutrients(items);
  return (
    <Page title={r.name} onClose={onClose}>
      <main>
        <p className="muted">{r.min} min · {n.kcal} kcal · {n.protein} g proteína · {n.carbs} g hidratos · {n.fat} g grasa</p>
        <h3>Ingredientes, 1 ración</h3>
        <ul>{Object.entries(items).map(([f, g]) => <li key={f}>{FOODS[f].name}: <b>{amount(f, g)}</b></li>)}</ul>
        <h3>Preparación</h3>
        <ol>{r.steps.map(s => <li key={s}>{s}</li>)}</ol>
      </main>
      {onSwap && <footer className="foot"><button className="primary" onClick={onSwap}><RefreshCw />Cambiar por otra</button></footer>}
    </Page>
  );
}

export default function Food({ food, setFood, foods, setFoods, profile, onWeight }) {
  const { notify, undoable } = useUI();
  const [setup, setSetup] = useState(false);
  const [view, setView] = useState('dia');
  const [day, setDay] = useState(today());
  const [open, setOpen] = useState(null); // { id, items, meal }
  const [swap, setSwap] = useState(null);
  const [adding, setAdding] = useState(null); // comida desde la que se añade
  const [extra, setExtra] = useState(null);

  const create = p => { if (food) { const before = food; undoable('Semana nueva', () => setFood(before)); } setFood({ profile: p, week: weekPlan(p, targets(p)), bought: [], people: food?.people ?? 1, shop: food?.shop ?? '', shift: 0, extras: food?.extras ?? [] }); onWeight(p.weight); setSetup(false); };
  const setupPage = setup && <Setup initial={food?.profile} known={profile} onDone={create} onClose={() => setSetup(false)} />;
  const recipes = prefs => (
    <div>{RECIPES.filter(r => allowed(r, prefs)).map(r => {
      const items = portion(r);
      return <button className="item" key={r.id} onClick={() => setOpen({ id: r.id, items })}><MealIcon meal={r.meal} /><span><b>{r.name}</b><small>{MEALS.find(m => m[0] === r.meal)[1]} · {r.min} min · {nutrients(items).kcal} kcal</small></span></button>;
    })}</div>
  );
  const detail = open && <Recipe r={recipe(open.id)} items={open.items} onClose={() => setOpen(null)} onSwap={open.meal ? () => { setSwap(open.meal); setOpen(null); } : null} />;

  const risk = food && (profile?.pregnant || profile?.condition) ? nutritionBlock({ ...food.profile, health: true }) : null;
  if (risk) return <main><h1>Comida</h1><p className="warn" role="alert">{risk}</p><h3>Recetas</h3>{recipes(food.profile)}{detail}</main>;

  if (!food) return (
    <main>
      <h1>Comida</h1>
      <section className="card"><h2>Tu semana de comidas</h2><p>Recetas fáciles para tu objetivo, con lista de la compra de productos corrientes.</p><button className="primary" onClick={() => setSetup(true)}><Sparkles />Crear mi plan</button></section>
      <Chips label="Vista" value={view === 'alimentos' ? view : 'recetas'} onChange={setView} options={[['recetas', 'Recetas', BookOpen], ['alimentos', 'Alimentos', Search]]} />
      {view === 'alimentos' ? <Foods mine={foods} setMine={setFoods} undoable={undoable} /> : recipes({})}{setupPage}{detail}
    </main>
  );

  const goal = targets(food.profile);
  const extras = (food.extras ?? []).filter(x => x.week === monday());
  const plan = dayPlan(food.week[day], goal, extras.filter(x => x.day === day)), over = plan.total.kcal - goal.kcal;
  const list = shoppingList(food.week, goal, food.people, extras);
  const protein = weekProtein(food.week, goal, extras);
  const c = weekCounts(food.week, goal, extras);
  const bring = Object.values(extras.filter(x => ['mio', 'super'].includes(x.kind)).reduce((o, x) => ({ ...o, [x.ref]: { ...x, g: (o[x.ref]?.g ?? 0) + x.g } }), {}));
  const add = x => { setFood({ ...food, extras: [...extras, { ...x, id: Date.now(), day, week: monday() }] }); setAdding(null); setView('dia'); undoable(`Añadido al ${LONG[day]}`, () => setFood(food)); };
  const drop = x => { setFood({ ...food, extras: extras.filter(e => e.id !== x.id) }); setExtra(null); undoable('Quitado del plan', () => setFood(food)); };
  const finder = meal => <Foods key={meal ?? 'todo'} mine={foods} setMine={setFoods} day={LONG[day]} meal={meal} onAdd={add} undoable={undoable} />;
  const copyList = async () => {
    const lines = [...list.map(([aisle, items]) => `${aisle}\n${items.map(([f, g]) => `- ${FOODS[f].name}: ${packs(f, g)?.text ?? amount(f, g)}`).join('\n')}`), ...(bring.length ? [`Mío\n${bring.map(x => `- ${x.name}: ${x.g} g`).join('\n')}`] : [])];
    try { await navigator.clipboard.writeText(lines.join('\n\n')); notify('Lista copiada. Pégala en WhatsApp o donde quieras.'); } catch { notify('No se ha podido copiar.'); }
  };
  const another = () => { const before = food; const shift = food.shift + 1; undoable('Semana nueva', () => setFood(before)); setFood({ ...food, shift, bought: [], week: weekPlan(food.profile, goal, shift) }); };

  return (
    <main>
      <h1>Comida</h1>
      <div className="views"><Chips label="Vista" value={view} onChange={setView} options={[['dia', 'Semana', CalendarDays], ['compra', 'Compra', ShoppingCart], ['recetas', 'Recetas', BookOpen], ['alimentos', 'Alimentos', Search]]} /></div>
      {view === 'dia' && <>
        <div className="days">{DAYS.map((d, i) => <button key={d} aria-pressed={i === day} onClick={() => setDay(i)}>{d}</button>)}</div>
        <section className="card totals">
          {[['kcal', 'kcal', ''], ['protein', 'Proteína', ' g'], ['carbs', 'Hidratos', ' g'], ['fat', 'Grasa', ' g']].map(([k, t, u]) => <div key={k}><b>{plan.total[k]}{u}</b><small>{t}</small><small>meta {goal[k]}{u}</small></div>)}
        </section>
        {protein < goal.protein * 0.85 && <p className="warn">{food.profile.avoid.length || food.profile.diet !== 'todo' ? 'Con lo que comes, la' : 'La'} semana se queda en unos {protein} g de proteína al día, y la meta son {goal.protein} g. {food.profile.avoid.length || food.profile.diet !== 'todo' ? 'Con tus filtros no tenemos recetas para llegar: un dietista-nutricionista puede ayudarte a completarla.' : 'Cambia alguna receta por otra con más proteína: al cambiarla, salen primero.'}</p>}
        {plan.meals.map(({ meal: m, name, r, s, extras: more, swapped }) => <React.Fragment key={m}>
          {s ? <button className="item" onClick={() => setOpen({ id: r.id, items: s.items, meal: m })}><MealIcon meal={m} /><span><small className="hot">{name}</small><b>{r.name}</b><small>{r.min} min · {s.kcal} kcal · {s.protein} g proteína</small></span></button>
            : !swapped && <p className="muted">{name}: ninguna receta cumple tus filtros.</p>}
          {more.map(x => <button className="item" key={x.id} onClick={() => setExtra(x)}><FoodIcon kind={x.kind} photo={foods.find(f => f.id === x.ref)?.photo} name={x.name} /><span><small className="hot">{name} · lo has añadido tú</small><b>{x.name}</b><small>{x.g} g · {extraNutrients(x).kcal} kcal · {extraNutrients(x).protein} g proteína</small></span></button>)}
        </React.Fragment>)}
        <button className="wide" onClick={() => setAdding('comida')}><Plus />Añadir algo que comes tú</button>
        {plan.scale !== 1 && <p className="muted">{over > goal.kcal * 0.1 ? `Este día queda unas ${over} kcal por encima de tu meta. No pasa nada por un día: no te saltes comidas para compensar.` : over < -goal.kcal * 0.1 ? `Este día queda unas ${-over} kcal por debajo de tu meta. Puedes añadir algo más.` : 'Las recetas de este día se han ajustado a lo que has añadido.'}</p>}
        <section className="card"><h2>Tu semana y la guía oficial</h2>
          {[['Legumbre', c.legumbre, 'al menos 4', c.legumbre >= 4], ['Pescado', c.pescado, 'al menos 3', c.pescado >= 3 || ['vegetariana', 'vegana'].includes(food.profile.diet) || food.profile.avoid.includes('pescado')], ['Carne', c.carne, 'como mucho 3', c.carne <= 3], ['Huevos', c.huevos, 'como mucho 4', c.huevos <= 4], ['Fruta y verdura al día', `${c.vegetal} g`, 'al menos 400 g', c.vegetal >= 400]].map(([t, n, rule, ok]) => <div className="rule" key={t}><span>{t}</span><b>{n}</b><small className={ok ? '' : 'need'}>{rule}</small></div>)}
          <p className="muted">Según la AESAN (España) y la OMS.</p>
        </section>
        {food.profile.diet === 'vegana' && <p className="warn">Con dieta vegana puede hacer falta un suplemento de vitamina B12. Consúltalo con tu médico o dietista-nutricionista.</p>}
        <button className="wide" onClick={another}><Shuffle />Otra combinación</button>
        <button className="wide" onClick={() => setSetup(true)}><SlidersHorizontal />Cambiar mis datos</button>
        <p className="muted">Estimaciones para adultos sanos, con valores medios de cada alimento. No es una dieta médica: consulta a un médico o dietista-nutricionista antes de seguirla. Si en 2 o 3 semanas tu peso no va como quieres, cambia tus datos.</p>
      </>}
      {view === 'compra' && <>
        <p className="muted">Para toda la semana. Los envases son aproximados: cambian según la marca.</p>
        <Chips wrap label="Dónde compras" value={food.shop ?? ''} onChange={shop => setFood({ ...food, shop })} options={[['', 'Cualquier súper'], ...SHOPS]} />
        <div className="row"><span>Personas</span><Chips label="Personas" value={food.people} onChange={people => setFood({ ...food, people })} options={[1, 2, 3, 4].map(n => [n, String(n)])} /></div>
        {list.map(([aisle, items]) => (
          <section key={aisle}><h3>{aisle}</h3>{items.map(([f, g]) => { const had = food.had?.[f] ?? g, some = food.bought.includes(f), got = some && had >= g; return (
            <label className={`check buy${got ? ' got' : ''}`} key={f}><input type="checkbox" checked={got} onChange={() => setFood({ ...food, had: { ...food.had, [f]: g }, bought: got ? food.bought.filter(x => x !== f) : [...food.bought.filter(x => x !== f), f] })} /><span>{FOODS[f].name}{(k => k && <small>Usas {amount(f, g)}{k.size && ` · ${k.text.split(' ')[1]} ${k.size}`}</small>)(packs(f, g))}{PRODUCTS[f]?.[food.shop] && <small>{PRODUCTS[f][food.shop]}</small>}{some && !got && <small className="need">Ya tienes {amount(f, had)}; te faltan {amount(f, g - had)}</small>}</span><b>{packs(f, g)?.text ?? amount(f, g)}</b></label>
          ); })}</section>
        ))}
        {bring.length > 0 && <section><h3>Lo que has añadido tú</h3>{bring.map(x => { const got = food.bought.includes(x.ref); return <label className={`check buy${got ? ' got' : ''}`} key={x.ref}><input type="checkbox" checked={got} onChange={() => setFood({ ...food, bought: got ? food.bought.filter(b => b !== x.ref) : [...food.bought, x.ref] })} /><span>{x.name}</span><b>{x.g} g</b></label>; })}</section>}
        <button className="wide" onClick={copyList}><Copy />Copiar la lista</button>
        {food.shop && <p className="muted">{food.shop === 'lidl' ? 'De Lidl hemos podido confirmar pocos productos. ' : ''}Vistos en diciembre de 2026 en: <a href={SHOP_SOURCE[food.shop][1]} target="_blank" rel="noreferrer">{SHOP_SOURCE[food.shop][0]}</a>. Pueden cambiar o no estar en tu tienda. La app no muestra precios ni tiene relación con el súper. Mira siempre la etiqueta, sobre todo si tienes alergia.</p>}
      </>}
      {view === 'recetas' && recipes(food.profile)}
      {view === 'alimentos' && finder()}
      {adding && <Page title="Añadir al plan" onClose={() => setAdding(null)}><main>{finder(adding)}</main></Page>}
      {extra && extras.some(x => x.id === extra.id) && <Sheet title={extra.name} onClose={() => setExtra(null)}>
        <p>{extra.g} g · {(n => `${n.kcal} kcal · ${n.protein} g proteína · ${n.carbs} g hidratos · ${n.fat} g grasa`)(extraNutrients(extra))}</p>
        <button className="danger" onClick={() => drop(extra)}><Trash2 />Quitar del plan</button>
        <button onClick={() => setExtra(null)}>Cerrar</button>
      </Sheet>}
      {setupPage}{detail}
      {swap && (
        <Sheet title="Cambiar por" onClose={() => setSwap(null)}>
          {options(swap, food.profile).filter(r => r.id !== food.week[day][swap]).map(r => ({ r, s: serve(r, swap, goal) })).sort((a, b) => b.s.protein - a.s.protein).map(({ r, s }) => (
            <button className="item" key={r.id} onClick={() => { setFood({ ...food, week: food.week.map((d, i) => (i === day ? { ...d, [swap]: r.id } : d)) }); setSwap(null); }}><span><b>{r.name}</b><small>{s.kcal} kcal · {s.protein} g proteína</small></span></button>
          ))}
          <button onClick={() => setSwap(null)}>Dejarla como está</button>
        </Sheet>
      )}
    </main>
  );
}
