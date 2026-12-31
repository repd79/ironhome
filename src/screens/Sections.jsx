import React, { useState } from 'react';
import { Page, Sheet } from '../ui.jsx';
import { Thumb } from '../viewer.jsx';
import { REHAB, TRAINING, toItems } from '../lib/sections.mjs';
import { canDo, EQUIPMENT } from '../lib/equipment.mjs';

const dose = i => `${i.sets} × ${i.reps[0]}–${i.reps[1]}${i.unit === 's' ? ' s' : ''}`;

function Items({ items, exercises, owned, onInfo }) {
  return items.map(i => {
    const e = exercises[i.key];
    const lacking = e.equipment.filter(q => q !== 'Bodyweight' && !owned.includes(q));
    return (
      <button className="bare exercise" key={i.key} onClick={() => onInfo(i.key)}>
        <Thumb exercise={i.key} />
        <span><b>{e.name}</b><small className="hot">{dose(i)}</small><small>{e.muscles}</small>{i.note && <small>{i.note}</small>}
          {lacking.length > 0 && <small className="need">Te falta: {lacking.map(q => EQUIPMENT[q] ?? q).join(', ')}</small>}</span>
      </button>
    );
  });
}

export function SectionList({ onOpen }) {
  return (
    <>
      <h3>Entrenar algo concreto</h3>
      <div className="tiles">{TRAINING.map(s => <button key={s.id} onClick={() => onOpen(s.id)}><Thumb exercise={toItems(s.items ?? s.phases[0][1])[0].key} /><span>{s.name}</span></button>)}</div>
      <h3>Recuperar una lesión</h3>
      <div className="tiles">{REHAB.map(s => <button key={s.id} onClick={() => onOpen(s.id)}><Thumb exercise={toItems(s.items ?? s.phases[0][1])[0].key} /><span>{s.name}</span></button>)}</div>
    </>
  );
}

export function SectionPage({ id, exercises, owned, busy, blocked, history = [], onInfo, onStart, onClose }) {
  const training = TRAINING.find(s => s.id === id);
  const rehab = REHAB.find(s => s.id === id);
  // Se abre en la última fase hecha; si dolió, en la anterior.
  const last = history.find(h => h.section === id);
  const hurt = last?.items.filter(i => i.effort === 'fuerte').map(i => exercises[i.key]?.name).filter(Boolean) ?? [];
  const [phase, setPhase] = useState(Math.max(0, (last?.phase ?? 0) - (hurt.length ? 1 : 0)));
  const [ask, setAsk] = useState(false);
  const s = training ?? rehab;
  const items = toItems(training ? training.items : rehab.phases[phase][1]);
  const ready = items.filter(i => canDo(exercises[i.key], owned));
  const start = () => onStart({ id: null, name: rehab ? `${s.name}: ${rehab.phases[phase][0].toLowerCase()}` : s.name, items: ready, rehab: Boolean(rehab), ...(rehab ? { section: id, phase } : {}) });
  return (
    <Page title={s.name} onClose={onClose}>
      <main>
        <p>{s.text}</p>
        {rehab && <>
          <p className="warn">Guía general, basada en las fuentes de abajo. Ningún fisio la ha revisado todavía: úsala solo si un médico o fisio ya te ha visto, y si te ha dado otras series, sigue las suyas.</p>
          <details><summary>No la hagas y pide ayuda médica si…</summary><ul>{s.flags.map(f => <li key={f}>{f}</li>)}</ul></details>
          {hurt.length > 0 && <p className="warn">La última vez te dolió: {hurt.join(', ')}. {last.phase > 0 ? 'Te abrimos la fase anterior.' : 'Si te sigue doliendo, no sigas y consulta a tu fisio o médico.'}</p>}
          <div className="chips">{rehab.phases.map(([name], n) => <button key={name} aria-pressed={n === phase} onClick={() => setPhase(n)}>{n + 1}. {name}</button>)}</div>
        </>}
        <Items items={items} exercises={exercises} owned={owned} onInfo={onInfo} />
        {rehab && <>
          <h3>Cuándo pasar de fase</h3>
          <p>No deberías sentir dolor al hacer los ejercicios. Pasa de fase cuando la completes así y tampoco duela al día siguiente. Si duele, vuelve a la anterior. Lo habitual es trabajar de 4 a 6 semanas, y más si es una lesión antigua.</p>
          <h3>En qué nos basamos</h3>
          <ul>{s.sources.map(([name, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{name}</a></li>)}</ul>
        </>}
      </main>
      <footer className="foot">
        <button className="primary" disabled={!ready.length || busy || Boolean(blocked)} onClick={() => (rehab ? setAsk(true) : start())}>
          {blocked ? 'Antes, revisa tus respuestas de salud' : busy ? 'Tienes un entreno a medias' : ready.length ? `Empezar · ${ready.length} ejercicios` : 'Te falta material'}
        </button>
      </footer>
      {ask === 'stop' && (
        <Sheet title="No hagas estos ejercicios" onClose={() => setAsk(false)}>
          <p className="warn" role="alert">Busca atención médica ahora. Si es grave, llama al 112.</p>
          <button className="primary" onClick={() => setAsk(false)}>Entendido</button>
        </Sheet>
      )}
      {ask === true && (
        <Sheet title="Antes de empezar" onClose={() => setAsk(false)}>
          <p>¿Te pasa algo de esto, o no te ha visto aún un médico o fisio?</p>
          <ul>{s.flags.map(f => <li key={f}>{f}</li>)}</ul>
          <button className="primary" onClick={start}>Nada de esto y ya me han visto: empezar</button>
          <button onClick={() => setAsk('stop')}>Sí, alguna</button>
        </Sheet>
      )}
    </Page>
  );
}
