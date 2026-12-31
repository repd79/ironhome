import React, { useEffect, useRef, useState } from 'react';
import { Page, Sheet, useUI } from '../ui.jsx';
import LoadView from './LoadView.jsx';
import { Thumb } from '../viewer.jsx';
import { ExerciseList } from './Exercises.jsx';
import { afterSet, buildItem, doneSets, groupOf, removeAt, swapItem } from '../lib/session.mjs';
import { beep } from '../lib/beep.js';
import { LEFT, patternOf, retest, warmups } from '../lib/progression.mjs';
import { PATTERNS, prescription } from '../lib/generator.mjs';
import { stepTo, weightsFor } from '../lib/plates.mjs';
import { canDo } from '../lib/equipment.mjs';

const TYPES = [undefined, 'C', 'F', 'B'];

function Rest({ endsAt, onChange }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  useEffect(() => { if (left === 0) { if (Date.now() - endsAt < 3000) beep(); onChange(null); } }, [left === 0]);
  return (
    <div className="rest" role="timer">
      <button onClick={() => onChange(endsAt - 15000)}>−15</button>
      <b>Descanso {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b>
      <button onClick={() => onChange(endsAt + 15000)}>+15</button>
      <button onClick={() => onChange(null)}>Saltar</button>
    </div>
  );
}

export default function Workout({ session, setSession, exercises, history, profile, favorites, notes, setNotes, onInfo, onMinimize, onFinish, onDiscard }) {
  const { notify, undoable } = useUI();
  const pending = x => x.sets.some(s => !s.done);
  // Al volver a un entreno se abre por donde ibas.
  const [index, setIndex] = useState(() => Math.max(0, session.items.findIndex(pending)));
  const top = useRef(null);
  const [sheet, setSheet] = useState(null); // 'salir' | 'terminar' | 'descartar'
  const [picker, setPicker] = useState(null); // 'cambiar' | 'anadir'
  const i = Math.min(index, Math.max(0, session.items.length - 1));
  const item = session.items[i];
  useEffect(() => { top.current?.scrollTo(0, 0); }, [i, item?.key]);
  const ex = item && exercises[item.key];
  const done = doneSets(session);
  const total = session.items.reduce((n, x) => n + x.sets.filter(y => y.type !== 'C').length, 0);

  const patchItem = patch => setSession(s => ({ ...s, items: s.items.map((x, n) => (n === i ? { ...x, ...patch } : x)) }));
  const patchSet = (k, patch) => patchItem({ sets: item.sets.map((x, n) => (n === k ? { ...x, ...patch } : x)) });
  // El peso nuevo pasa a las series siguientes que tenían el mismo.
  const setKg = (k, text) => {
    const kg = text.replace(',', '.').replace(/[^\d.]/g, ''), old = item.sets[k];
    if (Number(kg) > 500) return;
    patchItem({ sets: item.sets.map((x, n) => (n === k || (n > k && old.type !== 'C' && !x.done && x.type !== 'C' && x.kg === old.kg) ? { ...x, kg } : x)) });
  };
  const toggle = k => {
    const on = !item.sets[k].done;
    if (on && !Number(item.sets[k].reps)) { notify(item.unit === 's' ? 'Escribe cuántos segundos has aguantado.' : 'Escribe cuántas repeticiones has hecho.'); return; }
    notify(null);
    const items = session.items.map((x, n) => (n === i ? { ...x, sets: x.sets.map((y, m) => (m === k ? { ...y, done: on } : y)) } : x));
    const next = on && item.sets[k].type !== 'C' && item.tested ? afterSet(items, i) : { to: i, rest: on };
    const rest = item.sets[k].type === 'C' ? Math.min(60, item.rest) : item.rest;
    setSession(s => ({ ...s, items, restEndsAt: next.rest && rest ? Date.now() + rest * 1000 : null }));
    if (next.to !== i) setIndex(next.to);
  };
  const firstDone = item?.sets.filter(s => s.done && s.type !== 'C') ?? [];
  const testing = item && !item.tested && firstDone.length > 0 && firstDone.length <= 3 && Number(firstDone.at(-1).kg) > 0 && item.answered !== firstDone.length;
  const answer = left => {
    const r = retest(firstDone.at(-1).kg, left);
    // Con el peso ya claro, la superserie sigue con su pareja.
    const settled = !r.again || firstDone.length >= 3, next = settled ? afterSet(session.items, i) : { to: i, rest: true };
    const was = Number(firstDone.at(-1).kg), show = n => String(n).replace('.', ',');
    if (item.sets.some(s => !s.done && s.type !== 'C')) notify(`${ex.name}: ${Number(r.kg) === was ? `sigue con ${show(r.kg)} kg` : `próxima serie, ${show(r.kg)} kg (antes ${show(was)})`}`);
    if (next.to !== i) setIndex(next.to);
    if (!next.rest) setSession(s => ({ ...s, restEndsAt: null }));
    patchItem({ answered: firstDone.length, tested: settled, hint: r.again && firstDone.length < 3 ? 'Peso ajustado: haz otra serie y te vuelvo a preguntar.' : 'Peso ajustado para hoy.',
      sets: item.sets.map(s => (s.done || s.type === 'C' ? s : { ...s, kg: String(r.kg) })) });
  };
  const left = session.items.map((_, n) => n).filter(n => n !== i && pending(session.items[n]));
  const [from, to] = item ? groupOf(session.items, i) : [0, 0];
  const mates = session.items.slice(from, to + 1).filter(x => x !== item).map(x => exercises[x.key]?.name);
  const warm = item && !session.rehab && item.unit !== 's' && !item.sets.some(s => s.done || s.type === 'C') ? warmups(item.sets[0].kg, item.target) : [];
  const weights = ex && !session.rehab ? weightsFor(ex, profile.gear) : null;
  const current = Number((item?.sets.find(s => !s.done && s.type !== 'C') ?? item?.sets.at(-1))?.kg) || 0;
  const mount = weights?.get(current);
  const shift = by => { const kg = String(stepTo(current, weights, by)); patchItem({ sets: item.sets.map(s => (s.done || s.type === 'C' ? s : { ...s, kg })) }); };
  const undoSession = message => { const before = session; undoable(message, () => setSession(before)); };

  const similar = ex ? (PATTERNS[patternOf(ex.key)] ?? []).filter(k => k !== ex.key && exercises[k] && canDo(exercises[k], profile.owned)) : [];
  const pick = key => {
    if (picker === 'cambiar') setSession(s => swapItem(s, i, exercises[key], history, profile.gear));
    else {
      setSession(s => ({ ...s, changed: true, items: [...s.items, buildItem(exercises[key], { sets: 3, ...prescription(key, patternOf(key), profile.goal, profile.level) }, history, s.rehab, { deload: s.deload, gear: profile.gear })] }));
      setIndex(session.items.length);
    }
    setPicker(null);
  };

  return (
    <Page title={ex?.name ?? session.name} onClose={() => setSheet('salir')} actions={<button onClick={() => setSheet('terminar')}>Terminar</button>}>
      <main className="workout" ref={top}>
        <p className="muted">{session.name} · {done} de {total} series</p>
        {!item && <p>Añade el primer ejercicio.</p>}
        {item && ex && <>
          <div className="chips" aria-label="Ejercicios">
            {session.items.map((x, n) => <button key={n} aria-pressed={n === i} onClick={() => setIndex(n)}>{n + 1}{x.sets.every(s => s.done) ? ' ✓' : ''}</button>)}
          </div>
          <button className="bare how" onClick={() => onInfo(item.key)}><Thumb exercise={item.key} /><span><b>Cómo se hace</b><small>{item.target[0]}–{item.target[1]} {item.unit === 's' ? 'segundos' : 'repeticiones'}. {item.hint}</small></span></button>
          {mates.length > 0 && <p className="hot">Superserie con {mates.join(' y ')}. Descansas al acabar la vuelta.</p>}
          {item.note && <p>{item.note}</p>}
          <div className="sets">
            <div className="set head"><span>Serie</span><span>Antes</span><span>{ex.equipment.includes('Dumbbell') ? 'kg c/u' : 'kg'}</span><span>{item.unit === 's' ? 'Seg.' : 'Reps'}</span><span>Hecha</span></div>
            {item.sets.map((s, k) => (
              <div className={`set${s.done ? ' on' : ''}`} key={k}>
                <button className="type" aria-label={`Tipo de la serie ${k + 1}`} onClick={() => patchSet(k, { type: TYPES[(TYPES.indexOf(s.type) + 1) % 4] })}>{s.type ?? item.sets.slice(0, k + 1).filter(x => x.type !== 'C').length}</button>
                <small>{(p => (p && s.type !== 'C' ? `${p.kg ? `${String(p.kg).replace('.', ',')}×` : ''}${p.reps}` : '–'))(item.prev?.[item.sets.slice(0, k).filter(x => x.type !== 'C').length])}</small>
                <input aria-label={`Peso serie ${k + 1}`} inputMode="decimal" value={s.kg} onFocus={e => e.target.select()} onChange={e => setKg(k, e.target.value)} />
                <input aria-label={`Repeticiones serie ${k + 1}`} inputMode="numeric" value={s.reps} onFocus={e => e.target.select()} onChange={e => patchSet(k, { reps: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
                <button aria-pressed={s.done} aria-label={`Serie ${k + 1} hecha`} onClick={() => toggle(k)}>✓</button>
              </div>
            ))}
          </div>
          {weights && <div className="row mount"><button aria-label="Bajar al peso anterior" onClick={() => shift(-1)}>−</button>
            <span>{mount ? (mount.length ? `Por lado: ${mount.map(n => String(n).replace('.', ',')).join(' + ')}` : 'Sin discos') : weights.has(current) ? 'Mancuerna tuya' : 'Ese peso no lo puedes montar'}</span>
            <button aria-label="Subir al peso siguiente" onClick={() => shift(1)}>+</button></div>}
          <p className="muted">Toca el número: C calentamiento, F al fallo, B bajada de peso.</p>
          <div className="row">
            {warm.length > 0 && <button onClick={() => patchItem({ sets: [...warm, ...item.sets] })}>+ Calentamiento</button>}
            <button onClick={() => patchItem({ sets: [...item.sets, { ...item.sets.at(-1), done: false }] })}>+ Serie</button>
            <button disabled={item.sets.length < 2} onClick={() => { undoSession('Serie quitada'); patchItem({ sets: item.sets.slice(0, -1) }); }}>− Serie</button>
          </div>
          <LoadView brief exercise={ex} exercises={exercises} mass={profile.weight} kg={item.sets.find(x => !x.done)?.kg ?? item.sets[0].kg} className="viewer small" />
          <h3>{session.rehab ? '¿Te ha dolido?' : '¿Cómo ha ido?'}</h3>
          <div className="chips">
            {(session.rehab ? [['nada', 'Nada'], ['leve', 'Un poco'], ['fuerte', 'Sí, o va a más']] : [['facil', 'Fácil'], ['justo', 'Justo'], ['duro', 'Muy duro']]).map(([v, t]) => <button key={v} aria-pressed={item.effort === v} onClick={() => patchItem({ effort: v })}>{t}</button>)}
          </div>
          {item.effort === 'fuerte' && <p className="warn" role="alert">Para este ejercicio. Si el dolor sigue mañana, vuelve a la fase anterior y coméntaselo a tu fisio o médico.</p>}
          <label className="field">Nota para este ejercicio<input value={notes[item.key] ?? ''} maxLength={200} placeholder="Agarre, asiento, sensaciones…" onChange={e => setNotes({ ...notes, [item.key]: e.target.value })} /></label>
          <div className="row">
            <button onClick={() => setPicker('cambiar')}>Cambiar ejercicio</button>
            <button onClick={() => { undoSession(`Quitado: ${ex.name}`); setSession(s => ({ ...s, changed: true, items: removeAt(s.items, i) })); }}>Quitar</button>
          </div>
        </>}
        <button className="wide" onClick={() => setPicker('anadir')}>+ Añadir ejercicio</button>
        {i < session.items.length - 1 ? <button className="primary" onClick={() => setIndex(i + 1)}>Siguiente ejercicio</button>
          : left.length > 0 ? <button className="primary" onClick={() => setIndex(left[0])}>{left.length === 1 ? 'Te queda 1 ejercicio' : `Te quedan ${left.length} ejercicios`}</button>
          : item && <button className="primary" onClick={() => setSheet('terminar')}>Terminar entreno</button>}
      </main>
      {testing && <section className="ask" role="group" aria-label="Serie de prueba"><b>¿Cuántas más podrías haber hecho?</b>
        <div className="chips wrap">{LEFT.map(([v, t]) => <button key={v} onClick={() => answer(v)}>{t}</button>)}</div></section>}
      {session.restEndsAt && <Rest endsAt={session.restEndsAt} onChange={v => setSession(s => ({ ...s, restEndsAt: v }))} />}

      {sheet === 'salir' && (
        <Sheet title="¿Salir del entreno?" onClose={() => setSheet(null)}>
          <p>Llevas {done} {done === 1 ? 'serie hecha' : 'series hechas'}.</p>
          <button className="primary" onClick={() => setSheet(null)}>Seguir entrenando</button>
          <button onClick={onMinimize}>Continuar luego</button>
          {done > 0 && <button onClick={() => setSheet('terminar')}>Guardar y terminar</button>}
          <button className="danger" onClick={() => (done ? setSheet('descartar') : onDiscard())}>Descartar entreno</button>
        </Sheet>
      )}
      {sheet === 'descartar' && (
        <Sheet title="¿Descartar el entreno?" onClose={() => setSheet('salir')}>
          <p>{done === 1 ? 'Se borra 1 serie' : `Se borran ${done} series`} y no se guarda nada. Tu rutina no cambia.</p>
          <button className="danger" onClick={onDiscard}>Descartar</button>
          <button onClick={() => setSheet(null)}>Seguir entrenando</button>
        </Sheet>
      )}
      {sheet === 'terminar' && (
        <Sheet title="Terminar" onClose={() => setSheet(null)}>
          {done === 0 ? <p>No has marcado ninguna serie, así que no hay nada que guardar.</p> : <p>{done === 1 ? 'Se guarda 1 serie' : `Se guardan ${done} series`} de {total}.</p>}
          {done > 0 && <button className="primary" onClick={() => onFinish(false)}>Guardar sesión</button>}
          {done > 0 && session.changed && session.dayId && <button onClick={() => onFinish(true)}>Guardar y cambiar también la rutina</button>}
          <button className="danger" onClick={() => (done ? setSheet('descartar') : onDiscard())}>Descartar entreno</button>
          <button onClick={() => setSheet(null)}>Seguir entrenando</button>
        </Sheet>
      )}
      {picker && (
        <Page title={picker === 'cambiar' ? 'Cambiar ejercicio' : 'Añadir ejercicio'} onClose={() => setPicker(null)}>
          <main>
            {picker === 'cambiar' && similar.length > 0 && <>
              <h3>Parecidos</h3>
              {similar.slice(0, 5).map(k => <button key={k} className="wide" onClick={() => pick(k)}>{exercises[k].name}</button>)}
              <h3>Todos</h3>
            </>}
            <ExerciseList exercises={exercises} owned={profile.owned} favorites={favorites} onInfo={onInfo} onPick={pick} action="Elegir" />
          </main>
        </Page>
      )}
    </Page>
  );
}
