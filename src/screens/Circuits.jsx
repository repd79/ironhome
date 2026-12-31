import React, { useState } from 'react';
import { Shuffle } from 'lucide-react';
import { Chips, Page } from '../ui.jsx';
import { Thumb } from '../viewer.jsx';
import { ABOUT, KINDS, circuit } from '../lib/circuit.mjs';

export default function Circuits({ exercises, profile, busy, onInfo, onStart, onClock, onClose }) {
  const [kind, setKind] = useState('circuito');
  const [minutes, setMinutes] = useState(20);
  const [variant, setVariant] = useState(0);
  const day = circuit({ exercises, owned: profile.owned, kind, minutes, level: profile.level, zones: profile.zones, variant });
  const calm = kind === 'crossfit' && profile.level === 'principiante';
  return (
    <Page title="Circuitos" onClose={onClose}>
      <main>
        <Chips label="Formato" value={kind} onChange={setKind} options={Object.entries(KINDS)} />
        <p>{ABOUT[kind]}{calm ? ' Como empiezas, te lo doy por rondas y sin reloj.' : ''}</p>
        <Chips label="Minutos" value={minutes} onChange={setMinutes} options={[10, 15, 20, 30].map(n => [n, `${n} min`])} />
        {!day && <p className="warn">Con tu material y tus molestias no salen ejercicios suficientes.</p>}
        {day?.items.map(i => <button className="bare exercise" key={i.key} onClick={() => onInfo(i.key)}><Thumb exercise={i.key} /><span><b>{exercises[i.key].name}</b><small>{i.unit === 's' ? `${i.reps[0]} segundos` : i.reps[0] === i.reps[1] ? `${i.reps[0]} repeticiones` : `${i.reps[0]}–${i.reps[1]} repeticiones`}</small></span></button>)}
        {day && <button className="wide" onClick={() => setVariant(variant + 1)}><Shuffle />Otra combinación</button>}
        {kind !== 'circuito' && <p className="muted">Como mucho 3 días intensos por semana y no seguidos.</p>}
        {kind === 'crossfit' && <p className="warn">Orina muy oscura, hinchazón o un dolor muscular desproporcionado son una urgencia: llama al 112.</p>}
      </main>
      <footer className="foot"><button className="primary" disabled={!day || busy} onClick={() => (kind === 'circuito' || calm ? onStart(day) : onClock({ ...day, mode: kind === 'hiit' ? 'hiit' : 'amrap', minutes }))}>
        {busy ? 'Tienes un entreno a medias' : day && (kind === 'circuito' || calm) ? `Empezar · ${day.items[0].sets} vueltas` : 'Empezar'}</button></footer>
    </Page>
  );
}
