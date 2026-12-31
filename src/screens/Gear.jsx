import React, { useRef, useState } from 'react';
import { BrickWall, Disc3 } from 'lucide-react';
import { NumInput, Page, Sheet, useUI } from '../ui.jsx';
import { EQUIPMENT, imageOf } from '../lib/equipment.mjs';
import { GEAR, SIZES, parseWeights, weightsFor } from '../lib/plates.mjs';
import { patchPlace, withPlace } from '../lib/places.mjs';

const num = n => String(n).replace('.', ',');
export const EquipGrid = ({ owned, onChange }) => (
  <div className="equip">
    {Object.entries(EQUIPMENT).map(([k, name]) => (
      <button key={k} aria-pressed={owned.includes(k)} onClick={() => onChange(owned.includes(k) ? owned.filter(x => x !== k) : [...owned, k])}>
        {imageOf(k) ? <img src={`./equipo/${imageOf(k)}-on.webp`} alt="" /> : <i className="noimg">{k === 'Wall' ? <BrickWall /> : <Disc3 />}</i>}
        <span>{name}</span>
      </button>
    ))}
  </div>
);

/** Lugares donde se entrena, con su material y los pesos que se pueden montar. */
export default function Gear({ profile, setProfile, onClose }) {
  const { notify, undoable } = useUI();
  const top = useRef(null);
  const [naming, setNaming] = useState(null);
  const full = patchPlace(profile, {});
  const at = full.place, place = full.places[at], gear = { ...GEAR, ...place.gear };
  const set = patch => setProfile(patchPlace(full, patch));
  const setGear = patch => set({ gear: { ...gear, ...patch } });
  const [text, setText] = useState(null);
  const has = k => place.owned.includes(k), some = Object.values(gear.plates).some(Boolean);
  const list = weightsFor({ equipment: ['Barbell'] }, gear);

  return (
    <Page title="Lugares y pesos" onClose={onClose}>
      <main ref={top}>
        <div className="chips">
          {full.places.map((x, i) => <button key={i} aria-pressed={i === at} onClick={() => { setText(null); setProfile({ ...full, place: i }); }}>{x.name}</button>)}
          <button onClick={() => setNaming('')}>+ Lugar</button>
        </div>
        <label className="field">Nombre<input value={place.name} maxLength={24} onChange={e => set({ name: e.target.value })} /></label>
        <h3>Material de este lugar</h3>
        <EquipGrid owned={place.owned} onChange={owned => set({ owned })} />
        {has('Dumbbell') && <>
        <h3>Mancuernas</h3>
        <label className="field">Pesos que tienes, separados por espacios
          <input inputMode="text" placeholder="4 6 8 10 12,5" value={text ?? gear.dumbbells.map(num).join(' ')} onChange={e => { setText(e.target.value); setGear({ dumbbells: parseWeights(e.target.value) }); }} onBlur={() => setText(null)} /></label>
        {gear.dumbbells.length > 0 && <p className="muted">Tienes: {gear.dumbbells.map(num).join(' · ')} kg</p>}
        <label className="check"><input type="checkbox" checked={gear.loadable} onChange={e => setGear({ loadable: e.target.checked })} />Tengo mancuernas a las que les pongo discos</label>
        {gear.loadable && <label className="field">Peso de cada mancuerna vacía, en kg<NumInput value={gear.handle} min={0} max={10} onChange={handle => setGear({ handle })} /></label>}
        </>}
        {(has('Barbell') || has('Weight Plate') || (has('Dumbbell') && gear.loadable)) && <>
        <h3>{has('Barbell') ? 'Barra y discos' : 'Discos'}</h3>
        {has('Barbell') && <label className="field">Peso de la barra, en kg<NumInput value={gear.bar} min={1} max={30} onChange={bar => setGear({ bar })} /></label>}
        <p className="muted">¿Cuántos discos tienes de cada peso? Cuenta los sueltos, no las parejas.</p>
        <div className="nums">{SIZES.map(s => <label key={s}>{num(s)} kg<NumInput value={gear.plates[s] ?? 0} min={0} max={20} onChange={n => setGear({ plates: { ...gear.plates, [s]: n } })} /></label>)}</div>
        <p className="muted">{list && has('Barbell') ? `Con la barra puedes montar ${list.size} pesos, de ${num([...list.keys()][0])} a ${num([...list.keys()].at(-1))} kg.` : some ? '' : 'Sin discos apuntados, la app propone pesos sin ajustarlos a los tuyos.'}</p>
        </>}
        {full.places.length > 1 && <button className="wide danger" onClick={() => { undoable(`Borrado: ${place.name}`, () => setProfile(profile)); setProfile({ ...full, place: 0, places: full.places.filter((_, i) => i !== at) }); }}>Borrar este lugar</button>}
      </main>
      {naming !== null && <Sheet title="Lugar nuevo" onClose={() => setNaming(null)}>
        <label className="field">Nombre<input autoFocus value={naming} maxLength={24} placeholder="Gimnasio" onChange={e => setNaming(e.target.value)} /></label>
        <button className="primary" disabled={!naming.trim()} onClick={() => { setProfile({ ...full, place: full.places.length, places: [...full.places, { name: naming.trim(), owned: withPlace(full).owned, gear: null }] }); setNaming(null); top.current?.scrollTo(0, 0); notify(`Ahora editas: ${naming.trim()}`); }}>Crear</button>
        <button onClick={() => setNaming(null)}>Cancelar</button>
      </Sheet>}
    </Page>
  );
}
