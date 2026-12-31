import React, { useState } from 'react';
import { Apple, Beef, Camera, Candy, Carrot, Coffee, Cookie, Fish, ImagePlus, Milk, Moon, Nut, Pencil, Plus, ScanText, Soup, Store, Trash2, UserRound, Wheat } from 'lucide-react';
import { Chips, Page } from '../ui.jsx';
import { matches } from '../lib/search.mjs';
import { packOf } from '../lib/pack.mjs';
import { canReadLabels, scanLabel, shrinkPhoto, useFoods } from '../lib/foods.js';
import { MEALS, extraNutrients, productDoubt, productError } from '../lib/nutrition.mjs';

export const MEAL_ICONS = { desayuno: Coffee, comida: Soup, tentempie: Cookie, cena: Moon };
const GROUPS = [['P', 'Platos', Soup], ['mio', 'Míos', UserRound], ['super', 'Súper', Store], ['A', 'Fruta', Apple], ['V', 'Verdura', Carrot], ['C', 'Carne', Beef], ['F', 'Pescado', Fish], ['H', 'Huevos y lácteos', Milk], ['D', 'Pan y cereales', Wheat], ['S', 'Frutos secos y salsas', Nut], ['B', 'Dulces y bebidas', Candy]];
const ICON = Object.fromEntries(GROUPS.map(([k, , I]) => [k, I]));
const packImage = name => `./producto/${packOf(name)}.webp`;
export const FoodIcon = ({ kind, photo: own, name }) => { const Icon = ICON[kind] ?? UserRound, photo = own ?? (['mio', 'super'].includes(kind) ? packImage(name) : null); return photo ? <img className="badge photo" src={photo} alt="" /> : <i className="badge"><Icon /></i>; };
const num = t => t.replace(',', '.').replace(/[^\d.]/g, '');
const FIELDS = ['Calorías (kcal)', 'Proteína (g)', 'Hidratos (g)', 'Grasa (g)'];

function Editor({ initial, onSave, onDelete, onClose }) {
  const [p, setP] = useState(initial ?? { name: '', per: ['', '', '', ''], portion: '', photo: null });
  const [fail, setFail] = useState('');
  const [scan, setScan] = useState(null); // null, 'leyendo' o lo que ha encontrado
  const [checked, setChecked] = useState(null); // null si no se ha leído nada; lo leído de una foto hay que darlo por bueno
  const label = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScan('leyendo');
    try {
      const r = await scanLabel(file);
      if (r?.found) { setP(old => ({ ...old, per: r.per.map(v => (v == null ? '' : String(v))) })); setChecked(false); setUnit(false); }
      setScan(r ?? { found: 0 });
    } catch { setScan({ found: 0 }); }
  };
  const busy = scan === 'leyendo';
  // Se escriba como se escriba, se guarda por 100 g.
  const [unit, setUnit] = useState(false);
  const weighs = Number(p.portion) > 0, per = unit && weighs ? p.per.map(v => (v === '' ? '' : String(Math.round(Number(v) * 1000 / Number(p.portion)) / 10))) : p.per;
  const error = p.name.trim() && unit && !weighs ? 'Escribe cuántos gramos pesa una unidad.' : productError({ ...p, per }), doubt = error ? null : productDoubt(per);
  const photo = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { const photo = await shrinkPhoto(file); setP(old => ({ ...old, photo })); setFail(''); } catch { setFail('No se ha podido leer esa foto. Prueba con otra.'); }
  };
  return (
    <Page title={initial ? 'Editar producto' : 'Producto nuevo'} onClose={onClose}>
      <main>
        <label className="field">Nombre<input maxLength={60} value={p.name} onChange={e => setP({ ...p, name: e.target.value })} /></label>
        <h3>Foto (opcional)</h3>
        <div className="shot"><img src={p.photo ?? packImage(p.name)} alt={p.photo ? 'Foto del producto' : ''} />
          <div><label className="wide pick"><Camera />Hacer foto<input type="file" accept="image/*" capture="environment" onChange={photo} /></label>
            <label className="wide pick"><ImagePlus />Elegir foto<input type="file" accept="image/*" onChange={photo} /></label>
            {p.photo && <button className="wide" onClick={() => setP({ ...p, photo: null })}><Trash2 />Quitar foto</button>}</div></div>
        {fail && <p className="warn" role="alert">{fail}</p>}
        <p className="muted">Se guarda pequeña y solo en tu móvil.</p>
        <h3>Los números de la etiqueta</h3>
        {canReadLabels && <>
          <label className={`wide pick${busy ? ' busy' : ''}`}><ScanText />{busy ? 'Leyendo la etiqueta…' : 'Leer la etiqueta con la cámara'}<input type="file" accept="image/*" capture="environment" disabled={busy} onChange={label} /></label>
          <label className="wide pick"><ImagePlus />Leerla de una foto que ya tengo<input type="file" accept="image/*" disabled={busy} onChange={label} /></label>
          <p className="muted">Que se vea la tabla entera, recta y sin brillos. Se lee dentro del móvil y esa foto no se guarda. El lector es de Google y le envía datos técnicos de uso, como el modelo del móvil; la foto y el texto, no.</p>
        </>}
        <div role="status">{scan && !busy && (scan.found
          ? <p className="warn">{scan.found === 4 ? 'He rellenado los cuatro valores.' : `He leído ${scan.found} de 4: escribe los que faltan.`} {!scan.sure ? 'No he encontrado la columna «por 100 g»: podrían ser de una ración. Compruébalo.' : scan.found === 4 && !scan.fits ? 'Pero no cuadran entre sí: seguramente alguno está mal leído. Míralos uno a uno.' : 'Compáralos con la columna «por 100 g» de la etiqueta.'}</p>
          : <p className="warn">No he podido leer la tabla. Prueba más cerca, con luz y sin brillos, o escribe los números.</p>)}</div>
        <Chips wrap label="De qué cantidad son" value={unit} onChange={setUnit} options={[[false, 'Son por 100 g'], [true, 'Son de una unidad']]} />
        <p className="muted">{unit ? 'Lo que lleva una galleta, un yogur o un envase entero. Abajo dices cuánto pesa.' : 'Cópialos de la columna «por 100 g» o «por 100 ml».'}</p>
        <div className="nums pair">{FIELDS.map((t, i) => <label key={t}>{t}<input inputMode="decimal" value={p.per[i]} onChange={e => setP({ ...p, per: p.per.map((v, n) => (n === i ? num(e.target.value) : v)) })} /></label>)}</div>
        <label className="field">Cuántos gramos pesa una unidad{unit ? '' : ' (opcional)'}<input inputMode="numeric" placeholder="Por ejemplo, una galleta: 12" value={p.portion} onChange={e => setP({ ...p, portion: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
          <small>Una galleta, un yogur, una rebanada… Suele ponerlo en el envase. Así luego puedes decir «2 unidades».</small></label>
        {Number(p.portion) > 0 && Number(p.portion) < 5 && <p className="warn">¿Seguro que una pesa {p.portion} g? Aquí van los gramos de una, no cuántas te comes.</p>}
        {doubt && <p className="warn">{doubt}</p>}
        {checked != null && <label className="check"><input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} />He comprobado los números con la etiqueta</label>}
        {onDelete && <button className="wide danger" onClick={onDelete}><Trash2 />Borrar producto</button>}
      </main>
      <footer className="foot">{(error || checked === false) && <p className="muted">{error ?? 'Comprueba los números y marca la casilla.'}</p>}<button className="primary" disabled={Boolean(error) || checked === false || busy} onClick={() => onSave({ ...p, name: p.name.trim(), per: per.map(Number), each: Number(p.portion) > 0, portion: Number(p.portion) || 100 })}>Guardar producto</button></footer>
    </Page>
  );
}

function Amount({ item, day, start, onAdd, onEdit, onClose }) {
  const [g, setG] = useState(String(item.portion));
  const [meal, setMeal] = useState(start ?? 'comida');
  const [instead, setInstead] = useState(item.kind === 'P');
  const grams = Number(g), n = extraNutrients({ per: item.per, g: grams }), good = grams >= 1 && grams <= 3000;
  const name = MEALS.find(m => m[0] === meal)[1].toLowerCase();
  return (
    <Page title={item.name} onClose={onClose} actions={onEdit && <button className="icon" aria-label="Editar producto" onClick={onEdit}><Pencil /></button>}>
      <main>
        {['mio', 'super'].includes(item.kind) && <img className="big" src={item.photo ?? packImage(item.name)} alt="" />}
        {(item.brand || item.shop) && <p className="muted">{[item.brand, item.shop].filter(Boolean).join(' · ')}</p>}
        <label className="field">Cuánto comes, en gramos<input inputMode="numeric" value={g} onFocus={e => e.target.select()} onChange={e => setG(e.target.value.replace(/\D/g, '').slice(0, 4))} /></label>
        <Chips wrap label="Cantidad" value={grams} onChange={v => setG(String(v))} options={item.each ? [1, 2, 3, 4].map(n => [n * item.portion, n === 1 ? '1 unidad' : `${n} unidades`]) : [...new Map([[Math.round(item.portion / 2), 'Media ración'], [item.portion, item.unit ? `1 ración (${item.unit})` : '1 ración'], [item.portion * 2, 'Doble'], [100, '100 g'], [200, '200 g']].reverse()).entries()].sort((a, b) => a[0] - b[0])} />
        <section className="card totals">{[['kcal', 'kcal', ''], ['protein', 'Proteína', ' g'], ['carbs', 'Hidratos', ' g'], ['fat', 'Grasa', ' g']].map(([k, t, u]) => <div key={k}><b>{good ? n[k] : 0}{u}</b><small>{t}</small></div>)}</section>
        <p className="muted">Por 100 g: {item.per[0]} kcal, {item.per.slice(1).map((v, i) => `${String(v).replace('.', ',')} g de ${['proteína', 'hidratos', 'grasa'][i]}`).join(', ')}.</p>
        {onAdd && <>
          <h3>¿En qué comida del {day}?</h3>
          <Chips wrap label="Comida" value={meal} onChange={setMeal} options={MEALS.map(([m, t]) => [m, t, MEAL_ICONS[m]])} />
          <Chips wrap label="Cómo entra" value={instead} onChange={setInstead} options={[[true, 'Lo como en vez de la receta'], [false, 'Me como las dos cosas']]} />
          <p className="muted">{instead ? `Quita la receta de ${name} de ese día y ajusta las demás.` : 'Las recetas de ese día se ajustan un poco para hacerle sitio.'}</p>
        </>}
        <p className="muted">{item.kind === 'super' ? 'Datos de Open Food Facts, escritos por voluntarios. Pueden haber cambiado: manda la etiqueta, sobre todo si tienes alergia.' : item.kind === 'mio' ? 'Con los datos que escribiste tú.' : 'Es una media: cambia según la receta, el aceite y la marca.'}{onAdd && ' Aquí no se aplican tus filtros de dieta y alergias.'}</p>
      </main>
      {onAdd && <footer className="foot"><button className="primary" disabled={!good} onClick={() => onAdd({ ref: item.id, kind: item.kind, name: item.name, per: item.per, g: grams, meal, instead })}><Plus />Añadir a mi plan</button></footer>}
    </Page>
  );
}

/** Buscador de platos, alimentos y productos, y los que crea la persona. */
export default function Foods({ mine, setMine, day, meal, onAdd, undoable }) {
  const list = useFoods();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [limit, setLimit] = useState(30);
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null); // {} = nuevo
  const mineItem = p => ({ ...p, kind: 'mio', unit: p.each ? 'unidad' : '' });
  const own = mine.map(mineItem);
  const all = [...own, ...(list ?? [])];
  const search = loose => all.filter(f => (!group || f.kind === group) && (!query || matches(`${f.name} ${f.words ?? ''}`, query, loose)));
  const exact = search(false), found = exact.length || !query ? exact : search(true);
  const save = p => {
    const item = { ...p, id: p.id ?? `u:${Date.now()}` };
    setMine(old => (p.id ? old.map(x => (x.id === p.id ? item : x)) : [item, ...old]));
    setEdit(null);
    setOpen(onAdd || p.id ? mineItem(item) : null);
  };
  const drop = () => { const before = mine; setMine(mine.filter(x => x.id !== edit.id)); setEdit(null); setOpen(null); undoable('Producto borrado', () => setMine(before)); };
  return (
    <>
      <input className="search" type="search" aria-label="Buscar alimento" placeholder="Plato, alimento o producto" value={query} onChange={e => { setQuery(e.target.value); setLimit(30); }} />
      <button className="wide" onClick={() => setEdit({})}><Plus />Añadir un producto mío</button>
      <Chips label="Tipo" value={group} onChange={g => { setGroup(g); setLimit(30); }} options={[['', 'Todo'], ...GROUPS]} />
      {!list && <p className="muted">Cargando…</p>}
      {list && !found.length && <p>{group === 'mio' && !query ? 'Todavía no has añadido ningún producto.' : 'No lo tenemos. Puedes añadirlo tú con los datos de la etiqueta.'}</p>}
      {found.slice(0, limit).map(f => (
        <button className="item" key={f.id} onClick={() => setOpen(f)}><FoodIcon kind={f.kind} photo={f.photo} name={f.name} /><span><b>{f.name}</b><small>{f.shop ? `${[f.brand, f.shop].filter(Boolean).join(' · ')} · ${f.per[0]} kcal por 100 g` : `${extraNutrients({ per: f.per, g: f.portion }).kcal} kcal · ${f.unit ? `${f.unit}, ` : ''}${f.portion} g`}</small></span></button>
      ))}
      {found.length > limit && <button className="wide" onClick={() => setLimit(limit + 30)}>Ver más</button>}
      {list && <p className="muted">Platos y alimentos: tabla del Departamento de Agricultura de EE. UU. (USDA, FNDDS 2021-2023); algunos platos españoles los hemos calculado sumando sus ingredientes. Productos de súper: © Open Food Facts, licencia ODbL.</p>}
      {open && !edit && <Amount key={open.id} item={open} day={day} start={meal} onAdd={onAdd && (x => { onAdd(x); setOpen(null); })} onEdit={open.kind === 'mio' ? () => setEdit(open) : null} onClose={() => setOpen(null)} />}
      {edit && <Editor initial={edit.id ? { id: edit.id, name: edit.name, per: edit.per.map(String), portion: edit.each === false ? '' : String(edit.portion), photo: edit.photo } : null} onSave={save} onDelete={edit.id ? drop : null} onClose={() => setEdit(null)} />}
    </>
  );
}
