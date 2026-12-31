import React, { useEffect, useRef, useState } from 'react';
import { Chips, Page } from '../ui.jsx';
import { HELP, MODES, clock, mmss } from '../lib/timer.mjs';
import { beep } from '../lib/beep.js';

export default function Timer({ onClose }) {
  const [mode, setMode] = useState('amrap');
  const [minutes, setMinutes] = useState(10);
  const [start, setStart] = useState(null);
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
  const reset = () => { setStart(null); setPaused(null); setRounds(0); setResult(''); };

  return (
    <Page title="Cronómetro" onClose={onClose}>
      <main>
        {start === null ? <>
          <Chips wrap label="Formato" value={mode} onChange={setMode} options={Object.entries(MODES)} />
          <p>{HELP[mode]}</p>
          {mode !== 'tabata' && <Chips label="Minutos" value={minutes} onChange={setMinutes} options={[5, 8, 10, 12, 15, 20].map(n => [n, `${n} min`])} />}
          <button className="primary" onClick={() => { setNow(Date.now()); setStart(Date.now()); }}>Empezar</button>
          <p className="muted">Como mucho 3 días intensos por semana y no seguidos. Si empiezas o vuelves, dos semanas sin ir contra el reloj y no más de 50 repeticiones de un mismo movimiento.</p>
          <p className="warn">Orina muy oscura, hinchazón o un dolor muscular desproporcionado son una urgencia: llama al 112.</p>
        </> : <div className="clock">
          <p>{result || c.phase}</p>
          <b>{mmss(result && mode === 'fortime' ? Math.max(0, Math.floor(elapsed - 10)) : c.show)}</b>
          {(mode === 'amrap' || mode === 'fortime') && <button className="wide" disabled={Boolean(result)} onClick={() => setRounds(rounds + 1)}>Rondas: {rounds} · sumar una</button>}
          {!result && <div className="row">
            <button onClick={() => { if (paused === null) setPaused(Date.now()); else { setStart(start + Date.now() - paused); setNow(Date.now()); setPaused(null); } }}>{paused === null ? 'Pausa' : 'Seguir'}</button>
            {mode === 'fortime' && elapsed > 10 && <button onClick={() => { setPaused(paused ?? Date.now()); setResult('Terminado'); }}>He terminado</button>}
          </div>}
          <button onClick={reset}>{result ? 'Otra vez' : 'Parar'}</button>
        </div>}
      </main>
    </Page>
  );
}
