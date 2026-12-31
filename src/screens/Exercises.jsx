import React, { useMemo, useState } from 'react';
import { Chips, Page } from '../ui.jsx';
import { Thumb } from '../viewer.jsx';
import LoadView from './LoadView.jsx';
import { matches } from '../lib/search.mjs';
import { SKIP, ZONES } from '../lib/generator.mjs';
import { canDo, EQUIPMENT } from '../lib/equipment.mjs';

export function ExerciseList({ exercises, owned, favorites, onPick, onInfo, action = 'Ver' }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [onlyMine, setOnlyMine] = useState(true);
  const [onlyFav, setOnlyFav] = useState(false);
  const [limit, setLimit] = useState(30);
  const groups = useMemo(() => [...new Set(Object.values(exercises).map(e => e.group))], [exercises]);
  const list = Object.values(exercises).filter(e =>
    (!group || e.group === group) && (!onlyMine || canDo(e, owned)) && (!onlyFav || favorites.includes(e.key)) &&
    (!query || matches(`${e.name} ${e.aliases} ${e.group} ${e.material} ${e.muscles}`, query)));
  return (
    <>
      <input className="search" type="search" aria-label="Buscar ejercicio" placeholder="Ejercicio, músculo o aparato" value={query} onChange={e => { setQuery(e.target.value); setLimit(30); }} />
      <Chips label="Grupo" value={group} onChange={g => { setGroup(g); setLimit(30); }} options={[['', 'Todos'], ...groups.map(g => [g, g])]} />
      <div className="row">
        <label className="check"><input type="checkbox" checked={onlyMine} onChange={e => setOnlyMine(e.target.checked)} />Con mi material</label>
        <label className="check"><input type="checkbox" checked={onlyFav} onChange={e => setOnlyFav(e.target.checked)} />Favoritos</label>
      </div>
      <p className="muted">{list.length === 1 ? '1 ejercicio' : `${list.length} ejercicios`}</p>
      <div className="grid">{list.slice(0, limit).map(e => (
        <div className="tile" key={e.key}>
          <button className="bare" onClick={() => onInfo(e.key)}>
            <Thumb exercise={e.key} />
            <span><b>{e.name}</b><small>{e.muscles} · {e.material}</small></span>
          </button>
          {onPick && <button onClick={() => onPick(e.key)}>{action}</button>}
        </div>
      ))}</div>
      {list.length > limit && <button className="wide" onClick={() => setLimit(limit + 30)}>Ver más</button>}
    </>
  );
}

export function ExerciseDetail({ exercise: e, exercises, mass, zones = [], favorite, onFavorite, onAdd, addLabel, onClose }) {
  return (
    <Page title={e.name} onClose={onClose} actions={<button className="icon" aria-pressed={favorite} aria-label="Favorito" onClick={onFavorite}>{favorite ? '♥' : '♡'}</button>}>
      <main>
        <LoadView key={e.key} exercise={e} exercises={exercises} mass={mass} />
        <h1>{e.name}</h1>
        {zones.filter(z => SKIP[z]?.includes(e.key)).map(z => <p className="warn" key={z}>Carga bastante esta zona que te molesta: {ZONES[z].toLowerCase()}. Mejor elige otro.</p>)}
        <p className="muted">{e.equipment.map(q => EQUIPMENT[q] ?? 'Peso corporal').join(' · ')}</p>
        <div className="muscles"><p><small className="dot">Principales</small><b>{e.muscles}</b></p>{e.assistants && <p><small className="dot second">Secundarios</small><b>{e.assistants}</b></p>}</div>
        <p>{e.text}</p>
      </main>
      {onAdd && <footer className="foot"><button className="primary" onClick={onAdd}>+ {addLabel}</button></footer>}
    </Page>
  );
}
