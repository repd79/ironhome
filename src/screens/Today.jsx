import React, { useState } from 'react';
import { Bandage, Flame, Play, Plus, Repeat, Sparkles, Timer, TriangleAlert } from 'lucide-react';
import { Chips, Go, Sheet, date } from '../ui.jsx';
import { Thumb } from '../viewer.jsx';
import { deloadDue } from '../lib/progression.mjs';
import { ZONES, lasts } from '../lib/generator.mjs';
import { atPlace, doneSets, isStale } from '../lib/session.mjs';

export default function Today({ plan, exercises, session, history, blocked, stop, sore, onPain, profile, level, owned, places, onPlace, onCircuits, onStart, onTimer, onResume, onSaveSession, onDiscard, onSetup, onHealth }) {
  const [pick, setPick] = useState(false);
  const days = plan.days;
  const day = days[plan.next % Math.max(1, days.length)];
  const [hurts, setHurts] = useState(null);
  const here = atPlace(day, exercises, owned, { zones: sore, have: profile.owned, goal: profile.goal, level: profile.level });
  const names = zones => zones.map(z => ZONES[z].toLowerCase()).join(', ');
  const week = history.filter(s => Date.now() - s.finishedAt < 7 * 86400000).length;

  return (
    <main>
      <h1>Hoy</h1>
      {blocked && <section className="card accent" role="alert"><h2><TriangleAlert /> Antes de entrenar</h2><p>{blocked}</p>{stop ? <button onClick={() => onPain(null)}>Ya lo he consultado y puedo entrenar</button> : <button className="primary" onClick={onHealth}>Revisar mis respuestas</button>}</section>}
      {places?.list.length > 1 && !session && !blocked && <Chips label="Dónde entrenas hoy" value={places.at} onChange={onPlace} options={places.list.map((x, i) => [i, x.name])} />}
      {session && (
        <section className="card accent">
          <h2>{isStale(session) ? `Quedó a medias el ${date(session.startedAt)}` : 'Entreno en curso'}</h2>
          <p>{session.name} · {doneSets(session)} {doneSets(session) === 1 ? 'serie hecha' : 'series hechas'}</p>
          {!blocked && <button className="primary" onClick={onResume}><Play />Continuar</button>}
          <div className="row">
            {doneSets(session) > 0 && <button onClick={onSaveSession}>Guardar lo hecho</button>}
            <button className="danger" onClick={onDiscard}>Descartar</button>
          </div>
        </section>
      )}
      {!session && day && !blocked && (
        <section className="card">
          <p className="muted">Te toca</p>
          <h2>{day.name}</h2>
          <p className="muted">{here.items.length ? `${here.items.length} ejercicios · ${here.items.reduce((n, i) => n + i.sets, 0)} series · unos ${lasts(here.items)} min` : 'Sin ejercicios que puedas hacer aquí.'}</p>
          {here.missing.length > 0 && <p className="muted">Hoy se quedan fuera: {here.missing.map(k => exercises[k].name).join(', ')}.</p>}
          {sore.length > 0 && <p className="hot">Hoy cuidamos: {names(sore)}. {here.changes.length || here.missing.length ? 'Tu rutina no cambia, solo el entreno de hoy.' : 'No hemos encontrado aquí ejercicios de nuestra lista para esa zona. Si alguno te duele, cámbialo o quítalo.'}</p>}
          {here.changes.length > 0 && <small>{here.changes.map(([a, b]) => `${exercises[a].name} → ${exercises[b].name}`).join(' · ')}</small>}
          <button className="primary" disabled={!here.items.length} onClick={() => onStart(day)}><Play />Empezar</button>
          <ul className="plan">{here.items.map((i, n) => <li key={n}><Thumb exercise={i.key} /><span>{exercises[i.key].name}<small>{i.sets} × {i.reps[0]}–{i.reps[1]}{i.unit === 's' ? ' s' : ''}</small></span></li>)}</ul>
          {deloadDue(history, level) && <><p>Llevas semanas seguidas apretando. Si notas cansancio, haz una semana con la mitad de series y un 10 % menos de peso.</p><button onClick={() => onStart(day, true)}>Empezar en semana suave</button></>}
          {days.length > 1 && <button onClick={() => setPick(true)}><Repeat />Hacer otro día</button>}
        </section>
      )}
      {!session && !day && !blocked && (
        <section className="card">
          <h2>Aún no tienes rutina</h2>
          <p>Tres pasos y la tienes, con tu material.</p>
          <button className="primary" onClick={onSetup}><Sparkles />Crear mi rutina</button>
        </section>
      )}
      {!session && !blocked && <Go icon={Bandage} note="Adapta solo el entreno de hoy" onClick={() => setHurts(sore)}>{sore.length ? `Hoy te molesta: ${names(sore)} · Cambiar` : 'Hoy me molesta algo'}</Go>}
      {!session && !blocked && <Go icon={Plus} note="Empieza vacío y añade ejercicios" onClick={() => onStart(null)}>Entreno libre</Go>}
      {!session && !blocked && <Go icon={Flame} note="Corto e intenso, con tu material" onClick={onCircuits}>Circuito, HIIT o CrossFit</Go>}
      {!blocked && <Go icon={Timer} note="Por intervalos o contra el reloj" onClick={onTimer}>Cronómetro</Go>}
      <p className="muted">{week === 1 ? '1 entreno' : `${week} entrenos`} en los últimos 7 días.</p>
      {hurts && (
        <Sheet title="¿Qué te molesta hoy?" onClose={() => setHurts(null)}>
          <Chips wrap label="Zona que molesta hoy" value={hurts} onChange={z => setHurts(hurts.includes(z) ? hurts.filter(x => x !== z) : [...hurts, z])} options={Object.entries(ZONES)} />
          <p className="muted">Hoy cambiamos o quitamos los ejercicios que más la cargan. Mañana vuelve tu rutina normal.</p>
          <p className="warn">Si el dolor es nuevo y fuerte, o hay hinchazón, hormigueo o pérdida de fuerza, no entrenes y consulta a tu médico o fisio.</p>
          <button className="primary" onClick={() => { onPain(hurts.length ? { at: Date.now(), zones: hurts } : null); setHurts(null); }}>{hurts.length ? 'Adaptar el entreno de hoy' : 'No me molesta nada'}</button>
          <button className="danger" onClick={() => { onPain({ at: Date.now(), zones: hurts, stop: true }); setHurts(null); }}>Dolor en el pecho, ahogo, mareo o desmayo</button>
        </Sheet>
      )}
      {pick && (
        <Sheet title="¿Qué día haces hoy?" onClose={() => setPick(false)}>
          {days.map(d => <button key={d.id} onClick={() => { setPick(false); onStart(d); }}>{d.name}</button>)}
          <p className="muted">Si haces otro, al guardar la rotación sigue desde él.</p>
        </Sheet>
      )}
    </main>
  );
}
