import React, { useMemo, useState } from 'react';
import { Copy, Heart, Plus, Trash2 } from 'lucide-react';
import { Chips, Page, Sheet } from '../ui.jsx';
import { Thumb } from '../viewer.jsx';
import LoadView from './LoadView.jsx';
import { stepsOf } from '../lib/steps.mjs';
import { matches } from '../lib/search.mjs';
import { SKIP, ZONES } from '../lib/generator.mjs';
import { canDo, EQUIPMENT } from '../lib/equipment.mjs';

export function ExerciseList({ exercises, owned, favorites, onPick, onInfo, action = 'Ver', start = '', zones = [], children }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(start);
  const [onlyMine, setOnlyMine] = useState(true);
  const [onlyFav, setOnlyFav] = useState(false);
  const [limit, setLimit] = useState(30);
  const groups = useMemo(() => [...new Set(Object.values(exercises).map(e => e.group))], [exercises]);
  const search = (mine, loose) => Object.values(exercises).filter(e =>
    (!group || e.group === group) && (!mine || canDo(e, owned)) && (!onlyFav || favorites.includes(e.key)) &&
    (!query || matches(`${e.name} ${e.aliases} ${e.group} ${e.material} ${e.muscles}`, query, loose)));
  // Si no hay nada, se prueba con una errata; y si aún no hay, se cuenta lo que saldría con otro material.
  const exact = search(onlyMine), wide = exact.length || !onlyMine ? [] : search(false);
  const list = exact.length || wide.length || !query ? exact : search(onlyMine, true);
  const others = list.length || !onlyMine ? 0 : (wide.length || search(false, true).length);
  return (
    <>
      <input className="search" type="search" aria-label="Buscar ejercicio" placeholder="Ejercicio, músculo o aparato" value={query} onChange={e => { setQuery(e.target.value); setLimit(30); }} />
      {!query && children}
      <Chips label="Grupo" value={group} onChange={g => { setGroup(g); setLimit(30); }} options={[['', 'Todos'], ...groups.map(g => [g, g])]} />
      <div className="row">
        <label className="check"><input type="checkbox" checked={onlyMine} onChange={e => setOnlyMine(e.target.checked)} />Con mi material</label>
        <label className="check"><input type="checkbox" checked={onlyFav} onChange={e => setOnlyFav(e.target.checked)} />Favoritos</label>
      </div>
      {list.length ? <p className="muted">{list.length === 1 ? '1 ejercicio' : `${list.length} ejercicios`}</p>
        : others ? <><p>Nada con tu material.</p><button className="wide" onClick={() => setOnlyMine(false)}>Ver {others} con otro material</button></> : <p>No hay ningún ejercicio así.</p>}
      <div className="grid">{list.slice(0, limit).map(e => (
        <div className="tile" key={e.key}>
          <button className="bare" onClick={() => onInfo(e.key)}>
            <Thumb exercise={e.key} />
            <span><b>{e.name}</b><small>{e.muscles} · {e.material}</small>{zones.filter(z => SKIP[z]?.includes(e.key.split('~')[0])).map(z => <small className="hot" key={z}>Carga la zona que te molesta: {ZONES[z].toLowerCase()}</small>)}</span>
          </button>
          {onPick && <button onClick={() => onPick(e.key)}>{action}</button>}
        </div>
      ))}</div>
      {list.length > limit && <button className="wide" onClick={() => setLimit(limit + 30)}>Ver más</button>}
    </>
  );
}

export function ExerciseDetail({ exercise: e, exercises, mass, zones = [], favorite, onFavorite, onAdd, onCopy, onDelete, addLabel, onClose }) {
  const [naming, setNaming] = useState(null);
  return (
    <Page title={e.name} onClose={onClose} actions={<button className="icon" aria-pressed={favorite} aria-label="Favorito" onClick={onFavorite}><Heart fill={favorite ? 'currentColor' : 'none'} /></button>}>
      <main>
        <LoadView key={e.key} exercise={e} exercises={exercises} mass={mass} />
        {zones.filter(z => SKIP[z]?.includes(e.key.split('~')[0])).map(z => <p className="warn" key={z}>Este ejercicio usa la zona que te molesta: {ZONES[z].toLowerCase()}. Mejor elige otro.</p>)}
        <p className="muted">{e.equipment.map(q => EQUIPMENT[q] ?? 'Peso corporal').join(' · ')}</p>
        <div className="muscles"><p><small className="dot">Principales</small><b>{e.muscles}</b></p>{e.assistants && <p><small className="dot second">Secundarios</small><b>{e.assistants}</b></p>}</div>
        {(steps => steps && !(e.custom && e.text !== exercises[e.key.split('~')[0]]?.text) && <><h3>Paso a paso</h3><ol>{steps.map(s => <li key={s}>{s}</li>)}</ol></>)(stepsOf(e.key))}
        <p>{e.text}</p>
        {e.custom && <p className="muted">Ejercicio tuyo. La animación y la carga son las de: {exercises[e.key.split('~')[0]]?.name}.</p>}
        {onCopy && <button className="wide" onClick={() => setNaming({ name: '', text: '' })}><Copy />Crear uno mío a partir de este</button>}
        {e.custom && onDelete && <button className="wide danger" onClick={onDelete}><Trash2 />Borrar mi ejercicio</button>}
        {naming && <Sheet title="Mi ejercicio" onClose={() => setNaming(null)}>
          <label className="field">Nombre<input autoFocus maxLength={60} value={naming.name} onChange={x => setNaming({ ...naming, name: x.target.value })} /></label>
          <label className="field">Cómo lo haces (opcional)<textarea maxLength={500} value={naming.text} onChange={x => setNaming({ ...naming, text: x.target.value })} /></label>
          <p className="muted">Copia el material, los músculos y la animación.</p>
          <button className="primary" disabled={!naming.name.trim()} onClick={() => { onCopy(naming); setNaming(null); }}>Crear</button>
          <button onClick={() => setNaming(null)}>Cancelar</button>
        </Sheet>}
      </main>
      {onAdd && <footer className="foot"><button className="primary" onClick={onAdd}><Plus />{addLabel}</button></footer>}
    </Page>
  );
}
