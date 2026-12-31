import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, Link2, Pencil, Plus, Shuffle, Sparkles, Trash2, X } from 'lucide-react';
import { NumInput, Page, Sheet, useUI } from '../ui.jsx';
import { Thumb } from '../viewer.jsx';
import { ExerciseList } from './Exercises.jsx';
import { patternOf } from '../lib/progression.mjs';
import { removeAt } from '../lib/session.mjs';
import { prescription } from '../lib/generator.mjs';

const newId = () => `d${Date.now()}${Math.floor(Math.random() * 1000)}`;

export default function Routine({ plan, setPlan, exercises, profile, favorites, onInfo, onSetup, onShuffle, canOne }) {
  const { undoable } = useUI();
  const [open, setOpen] = useState(plan.days[0]?.id);
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const [mix, setMix] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const day = plan.days.find(d => d.id === open) ?? plan.days[0];

  const change = (next, message) => { if (message) { const before = plan; undoable(message, () => setPlan(before)); } setPlan(next); };
  const setDay = (patch, message) => change({ ...plan, days: plan.days.map(d => (d.id === day.id ? { ...d, ...patch } : d)) }, message);
  const setItem = (i, patch) => setDay({ items: day.items.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
  const move = (i, by) => { const items = [...day.items]; const [x] = items.splice(i, 1); items.splice(i + by, 0, { ...x, link: false }); setEditing(i + by); if (i > 0) items[i - 1] = { ...items[i - 1], link: false }; setDay({ items }); };
  const addDay = copy => {
    const d = { id: newId(), name: copy ? `${day.name} (copia)` : `Día ${plan.days.length + 1}`, items: copy ? day.items.map(i => ({ ...i })) : [] };
    change({ ...plan, days: [...plan.days, d] });
    setOpen(d.id);
  };

  return (
    <main>
      <h1>Mi rutina</h1>
      <div className="chips wrap">
        {plan.days.map(d => <button key={d.id} aria-pressed={d.id === day?.id} onClick={() => { setOpen(d.id); setEditing(null); }}>{d.name}</button>)}
        <button onClick={() => addDay(false)}><Plus />Día</button>
      </div>
      {plan.missing?.includes('tironH') && plan.missing.includes('tironV') && <p className="warn">Sin barra, bandas, TRX ni mancuernas la espalda no se puede entrenar bien.</p>}
      {day && <>
        <label className="field">Nombre del día<input value={day.name} onChange={e => setDay({ name: e.target.value })} /></label>
        {day.items.map((item, i) => {
          const e = exercises[item.key];
          if (!e) return null;
          return (
            <section className="card" key={`${item.key}-${i}`}>
              <button className="bare" onClick={() => onInfo(item.key)}><Thumb exercise={item.key} /><span><b>{e.name}</b><small className="hot">{item.sets} × {item.reps[0]}–{item.reps[1]}{item.unit === 's' ? ' s' : ''} · descanso {Math.floor(item.rest / 60)}:{String(item.rest % 60).padStart(2, '0')}</small><small>{e.material}</small></span></button>
              {editing !== i && item.link && <small className="hot">En superserie con el siguiente</small>}
              <button aria-expanded={editing === i} onClick={() => setEditing(editing === i ? null : i)}>{editing === i ? <><Check />Listo</> : <><Pencil />Editar</>}</button>
              {editing === i && <><div className="nums">
                {[['Series', item.sets, v => setItem(i, { sets: v }), 1, 10], [item.unit === 's' ? 'Seg. mín.' : 'Reps mín.', item.reps[0], v => setItem(i, { reps: [v, Math.max(v, item.reps[1])] }), 1, 100],
                  [item.unit === 's' ? 'Seg. máx.' : 'Reps máx.', item.reps[1], v => setItem(i, { reps: [Math.min(v, item.reps[0]), v] }), 1, 100], ['Descanso (s)', item.rest, v => setItem(i, { rest: v }), 0, 600]].map(([name, value, apply, min, max]) => (
                  <label key={name}>{name}<NumInput value={value} min={min} max={max} onChange={apply} /></label>
                ))}
              </div>
              <div className="row">
                <button className="icon" disabled={!i} onClick={() => move(i, -1)} aria-label="Subir"><ArrowUp /></button>
                <button className="icon" disabled={i === day.items.length - 1} onClick={() => move(i, 1)} aria-label="Bajar"><ArrowDown /></button>
                <button onClick={() => { setEditing(null); setDay({ items: removeAt(day.items, i) }, `Quitado: ${e.name}`); }}><X />Quitar</button>
              </div>
              {i < day.items.length - 1 && <button aria-pressed={Boolean(item.link)} onClick={() => setItem(i, { link: !item.link })}><Link2 />{item.link ? 'En superserie con el siguiente' : 'Unir con el siguiente (superserie)'}</button>}</>}
            </section>
          );
        })}
        <button className="wide" onClick={() => setAdding(true)}><Plus />Añadir ejercicio</button>
        <div className="row">
          <button onClick={() => addDay(true)}><Copy />Duplicar día</button>
          <button className="danger" onClick={() => change({ ...plan, next: 0, days: plan.days.filter(d => d.id !== day.id) }, `Borrado: ${day.name}`)}><Trash2 />Borrar día</button>
        </div>
      </>}
      {plan.days.length > 0 && profile.age && !profile.blocked && <button className="wide" onClick={() => setMix(true)}><Shuffle />Otra combinación</button>}
      {mix && <Sheet title="Otra combinación" onClose={() => setMix(false)}>
        <p>Cambia los ejercicios por otros de tu material. Se pierden los ajustes y superseries de los días que cambies.</p>
        {canOne(plan.days.indexOf(day)) && <button className="primary" onClick={() => { setMix(false); setEditing(null); onShuffle(day.id); }}>Solo {day.name}</button>}
        <button onClick={() => { setMix(false); setEditing(null); onShuffle(null); }}>{plan.days.length === 1 ? 'Cambiar el día' : `Los ${plan.days.length} días`}</button>
        <button onClick={() => setMix(false)}>Cancelar</button>
      </Sheet>}
      <button className="wide" onClick={() => (plan.days.length ? setConfirm(true) : onSetup())}><Sparkles />Generar rutina nueva</button>
      {confirm && (
        <Sheet title="¿Rehacer la rutina?" onClose={() => setConfirm(false)}>
          <p>Sustituye los días actuales. Tu historial no cambia.</p>
          <button className="primary" onClick={() => { setConfirm(false); onSetup(); }}>Seguir</button>
          <button onClick={() => setConfirm(false)}>Cancelar</button>
        </Sheet>
      )}
      {adding && day && (
        <Page title="Añadir ejercicio" onClose={() => setAdding(false)}>
          <main>
            <ExerciseList exercises={exercises} owned={profile.owned} favorites={favorites} onInfo={onInfo} action="Añadir" zones={profile.zones} onPick={key => {
              const p = prescription(key, patternOf(key), profile.goal, profile.level);
              setDay({ items: [...day.items, { key, sets: 3, ...p }] });
              setAdding(false);
            }} />
          </main>
        </Page>
      )}
    </main>
  );
}
