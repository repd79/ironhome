import React, { useEffect, useRef, useState } from 'react';
import { Flag, Pause, Play, Plus, RotateCcw, Save, Square } from 'lucide-react';
import { Chips, Page, Sheet } from '../ui.jsx';
import { Viewer } from '../viewer.jsx';
import { HELP, MODES, clock, clockRecord, mmss } from '../lib/timer.mjs';
import { beep } from '../lib/beep.js';

export default function Timer({ wod, exercises, onSave, onClose }) {
  const [mode, setMode] = useState(wod?.mode ?? 'amrap');
  const [minutes, setMinutes] = useState(wod?.minutes ?? 10);
  const [start, setStart] = useState(wod ? Date.now() : null);
  const [paused, setPaused] = useState(null);
  const [rounds, setRounds] = useState(0);
  const [result, setResult] = useState('');
  const [now, setNow] = useState(Date.now());
  const running = start !== null && paused === null && !result;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    let lock;
    navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});
    return () => { clearInterval(t); lock?.release(); };
  }, [running]);
  const elapsed = start === null ? 0 : ((paused ?? now) - start) / 1000;
  const c = clock(mode, minutes, Math.max(0, elapsed));
  const before = useRef('');
  useEffect(() => {
    if (start !== null && before.current && before.current !== c.phase) beep();
    before.current = start === null ? '' : c.phase;
    if (start !== null && c.over && !result) setResult(mode === 'amrap' ? `${rounds} rondas` : mode === 'fortime' ? 'Tiempo máximo alcanzado' : 'Completado');
  }, [c.phase, start]);
  const [leaving, setLeaving] = useState(false);
  const pause = () => setPaused(paused ?? Date.now());
  const resume = () => { setStart(start + Date.now() - paused); setNow(Date.now()); setPaused(null); };
  const leave = () => { if (start === null || (result && !wod)) onClose(); else { if (!result) pause(); setLeaving(true); } };
  const reset = () => { setStart(null); setPaused(null); setRounds(0); setResult(''); };

  const turn = wod && mode === 'hiit' ? wod.items[(Math.max(c.round, 1) - 1 + (c.on || !c.round ? 0 : 1)) % wod.items.length].key : null;

  return (
    <Page title={wod?.name ?? 'Cronómetro'} onClose={leave}>
      <main>
        {start === null ? <>
          {wod ? <>
            <h1>{wod.name} · {minutes} min</h1>
            <ol>{wod.items.map(x => <li key={x.key}>{exercises[x.key].name}{mode === 'hiit' ? '' : `: ${x.reps[0]} ${x.unit === 's' ? 'segundos' : 'repeticiones'}`}</li>)}</ol>
          </> : <>
            <Chips wrap label="Formato" value={mode} onChange={setMode} options={Object.entries(MODES)} />
            <p>{HELP[mode]}</p>
          </>}
          {!wod && mode !== 'tabata' && <Chips label="Minutos" value={minutes} onChange={setMinutes} options={[5, 8, 10, 12, 15, 20].map(n => [n, `${n} min`])} />}
          <button className="primary" onClick={() => { setNow(Date.now()); setStart(Date.now()); }}><Play />Empezar</button>
          <p className="muted">Como mucho 3 días intensos por semana y no seguidos. Si empiezas o vuelves, dos semanas sin ir contra el reloj y no más de 50 repeticiones de un mismo movimiento.</p>
          <p className="warn">Orina muy oscura, hinchazón o un dolor muscular desproporcionado son una urgencia: llama al 112.</p>
        </> : <div className={`clock ${result ? '' : mode === 'hiit' && c.on ? 'work' : 'pause'}`}>
          <p>{result || c.phase}</p>
          <b>{mmss(result && mode === 'fortime' ? Math.max(0, Math.floor(elapsed - 10)) : c.show)}</b>
          {wod && !result && (mode === 'hiit' ? <h2>{c.on ? '' : 'Ahora viene: '}{exercises[wod.items[(Math.max(c.round, 1) - 1 + (c.on || !c.round ? 0 : 1)) % wod.items.length].key].name}</h2>
            : <ol className="muted">{wod.items.map(x => <li key={x.key}>{x.reps[0]}{x.unit === 's' ? ' s' : ''} {exercises[x.key].name}</li>)}</ol>)}
          {turn && !result && <Viewer exercise={turn} className="viewer small" scrolls />}
          {(mode === 'amrap' || mode === 'fortime') && <button className="wide" disabled={Boolean(result) && !wod} onClick={() => setRounds(rounds + 1)}><Plus />Rondas: {rounds} · sumar una</button>}
          {!result && <div className="row">
            <button onClick={paused === null ? pause : resume}>{paused === null ? <><Pause />Pausa</> : <><Play />Seguir</>}</button>
            {mode === 'fortime' && elapsed > 10 && <button onClick={() => { setPaused(paused ?? Date.now()); setResult('Terminado'); }}>He terminado</button>}
          </div>}
          {wod && !result && elapsed > 10 && <button className="wide" onClick={() => { pause(); setLeaving('terminar'); }}><Flag />Terminar</button>}
          {wod && result && !clockRecord(wod, { startedAt: start, rounds, elapsed }).items.length && <p>{mode === 'hiit' ? 'No has completado ningún intervalo, así que no hay nada que guardar.' : 'Suma las rondas que hayas hecho para poder guardarlo.'}</p>}
          {wod && result && <button className="primary" disabled={!clockRecord(wod, { startedAt: start, rounds, elapsed }).items.length} onClick={() => onSave(clockRecord(wod, { startedAt: start, rounds, elapsed }))}><Save />Guardar entreno</button>}
          {!wod && <button onClick={() => { if (result) reset(); else { pause(); setLeaving('parar'); } }}>{result ? <><RotateCcw />Otra vez</> : <><Square />Parar</>}</button>}
        </div>}
      </main>
      {leaving && <Sheet title={leaving === 'terminar' ? '¿Terminar ya?' : result ? '¿Salir sin guardar?' : '¿Parar el cronómetro?'} onClose={() => setLeaving(false)}>
        <p>{result ? 'Este entreno no se guardará.' : 'Está en pausa.'}</p>
        <button className="primary" onClick={() => { setLeaving(false); if (!result) resume(); }}>{result ? 'Volver' : 'Seguir'}</button>
        <button className="danger" onClick={() => { if (leaving === 'terminar') { setResult('Terminado antes'); setLeaving(false); } else if (leaving === 'parar') { reset(); setLeaving(false); } else onClose(); }}>{leaving === 'terminar' ? 'Terminar' : result ? 'Salir' : 'Parar'}</button>
      </Sheet>}
    </Page>
  );
}
