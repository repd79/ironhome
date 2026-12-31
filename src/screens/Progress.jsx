import React, { useState } from 'react';
import { Page, date, useUI } from '../ui.jsx';
import { weeklySets } from '../lib/session.mjs';
import { volumeFor } from '../lib/generator.mjs';

function Detail({ session, exercises, onChange, onDelete, onSaveDay, onClose }) {
  const [items, setItems] = useState(session.items);
  const edit = (i, k, field, v) => setItems(items.map((x, n) => n !== i ? x : { ...x, sets: x.sets.map((s, m) => (m === k ? { ...s, [field]: v } : s)) }));
  const save = () => {
    onChange({ ...session, items: items.map(x => ({ ...x, sets: x.sets.map(s => ({ ...s, reps: Number(s.reps) || 0, kg: Number(s.kg) || 0 })) })) });
    onClose();
  };
  return (
    <Page title={session.name} onClose={onClose} actions={<button onClick={save}>Guardar</button>}>
      <main>
        <p className="muted">{date(session.finishedAt)} · {Math.max(1, Math.round((session.finishedAt - session.startedAt) / 60000))} min</p>
        {items.map((item, i) => (
          <section className="card" key={i}>
            <b>{exercises[item.key]?.name ?? item.key}</b>
            {item.sets.map((s, k) => (
              <div className="set" key={k}>
                <span>{k + 1}</span>
                <input aria-label="Peso en kg" inputMode="decimal" value={s.kg} onChange={e => edit(i, k, 'kg', e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))} />
                <input aria-label={item.unit === 's' ? 'Segundos' : 'Repeticiones'} inputMode="numeric" value={s.reps} onChange={e => edit(i, k, 'reps', e.target.value.replace(/\D/g, ''))} />
                <span className="muted">kg · {item.unit === 's' ? 's' : 'reps'}</span>
              </div>
            ))}
          </section>
        ))}
        <button className="wide" onClick={() => { onSaveDay(session); onClose(); }}>Guardar como día de mi rutina</button>
        <button className="wide danger" onClick={() => { onDelete(); onClose(); }}>Borrar entreno</button>
      </main>
    </Page>
  );
}

export default function Progress({ history, setHistory, exercises, profile, onSaveDay }) {
  const { undoable } = useUI();
  const [open, setOpen] = useState(null);
  const muscles = weeklySets(history, exercises);
  const [low, high] = volumeFor(profile.goal, profile.level);
  const max = muscles[0]?.[1] ?? 1;
  const best = {};
  for (const s of history) for (const item of s.items) for (const set of item.sets) if (set.kg > (best[item.key] ?? 0)) best[item.key] = set.kg;
  const current = history.find(s => s.id === open);
  return (
    <main>
      <h1>Progreso</h1>
      {!history.length && <p>Cuando guardes un entreno aparecerá aquí.</p>}
      {muscles.length > 0 && <section className="card">
        <h2>Series por músculo, 7 días</h2>
        <p className="muted">Para tu objetivo y nivel, entre {low} y {high} {profile.goal === 'fuerza' ? 'por levantamiento principal' : 'por músculo grande'}.</p>
        {muscles.map(([m, n]) => <div className="meter" key={m}><span>{m}</span><i style={{ width: `${(n / max) * 100}%` }} /><b>{String(n).replace('.', ',')}</b></div>)}
      </section>}
      {Object.keys(best).length > 0 && <section className="card">
        <h2>Tu máximo peso</h2>
        {Object.entries(best).map(([k, kg]) => <p key={k}>{exercises[k]?.name ?? k}: <b>{String(kg).replace('.', ',')} kg</b></p>)}
      </section>}
      {history.map(s => (
        <button className="item" key={s.id} onClick={() => setOpen(s.id)}>
          <span><b>{s.name}</b><small>{date(s.finishedAt)} · {(n => `${n} ${n === 1 ? 'serie' : 'series'}`)(s.items.reduce((n, i) => n + i.sets.length, 0))}</small></span>
        </button>
      ))}
      {current && <Detail session={current} exercises={exercises} onSaveDay={onSaveDay} onClose={() => setOpen(null)}
        onChange={next => setHistory(history.map(s => (s.id === next.id ? next : s)))}
        onDelete={() => { const before = history; undoable('Entreno borrado', () => setHistory(before)); setHistory(history.filter(s => s.id !== current.id)); }} />}
    </main>
  );
}
