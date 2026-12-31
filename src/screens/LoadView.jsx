import React, { useEffect, useMemo, useState } from 'react';
import { Viewer, usePostures } from '../viewer.jsx';
import { loads } from '../lib/load.mjs';
import { patternOf } from '../lib/progression.mjs';
import { PATTERNS } from '../lib/generator.mjs';

const NAMES = { lumbar: 'Zona lumbar', cadera: 'Cadera', rodilla: 'Rodilla', tobillo: 'Tobillo', hombro: 'Hombro', codo: 'Codo' };
const FIVE = n => Math.round(n / 5) * 5;
const colour = v => (v < 2 ? '#00b0cd' : v < 4 ? '#9ec94a' : v < 6.5 ? '#ffa500' : v < 9 ? '#ff5c00' : '#ff2010');
const word = v => (v < 4 ? 'baja' : v < 6.5 ? 'media' : v < 9 ? 'alta' : 'muy alta');

/** Visor con la vista Carga: peso, articulaciones encendidas y comparación con ejercicios parecidos. */
export default function LoadView({ exercise: ex, exercises, mass, kg: start, className, brief = false }) {
  const [layer, setLayer] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [joint, setJoint] = useState(null);
  const [compare, setCompare] = useState(false);
  const [more, setMore] = useState(!brief);
  useEffect(() => { setChosen(null); setMore(!brief); setCompare(false); }, [ex.key]);
  const on = layer === 3;
  const weighted = ex.equipment.some(e => ['Barbell', 'Dumbbell', 'Weight Plate'].includes(e));
  const alike = compare ? (PATTERNS[patternOf(ex.key)] ?? []).filter(k => k !== ex.key && exercises[k]) : [];
  const frames = usePostures(on ? [ex.key, ...alike] : []);
  const mine = frames[ex.key];
  const first = start ? Number(start) * (ex.pair ? 2 : 1) : ex.equipment.includes('Barbell') ? 40 : 16;
  const kg = weighted ? chosen ?? first : 0;
  const body = Number(mass) || 70;
  const result = useMemo(() => (mine ? loads(ex, mine, body, kg) : null), [mine, ex, body, kg]);
  const joints = result?.joints ?? null;
  const picked = joints ? (joints[joint] ? joint : Object.keys(joints).sort((a, b) => Math.max(...joints[b].level) - Math.max(...joints[a].level))[0]) : null;
  const rows = picked && compare ? [ex.key, ...alike].map(k => {
    const e = exercises[k];
    const needs = e.equipment.some(q => ['Barbell', 'Dumbbell', 'Weight Plate'].includes(q));
    const r = frames[k] && loads(e, frames[k], body, needs ? (kg || 16) : 0);
    return r?.joints?.[picked] && { key: k, name: e.name, turn: r.joints[picked].turn, top: Math.max(...r.joints[picked].level), kg: needs ? (kg || 16) : 0 };
  }).filter(Boolean).sort((a, b) => a.turn - b.turn) : [];
  const waiting = alike.some(k => !(k in frames));

  return (
    <>
      <Viewer exercise={ex.key} className={className} joints={joints} onLayer={setLayer} scrolls={brief} />
      {on && (
        <section className="card loads" aria-label="Carga en las articulaciones">
          {!result && <p>Calculando…</p>}
          {result?.why && <p><b>Aquí no lo calculamos.</b> {result.why}</p>}
          {joints && <>
            {more && weighted && <label className="dial"><span>Peso total <b>{kg} kg</b></span>
              <input type="range" min="0" max="200" step={ex.equipment.includes('Barbell') ? 2.5 : 1} value={kg} onChange={e => setChosen(Number(e.target.value))} /></label>}
            <div className="joints">{Object.entries(joints).map(([k, j]) => (
              <button key={k} aria-pressed={k === picked} onClick={() => setJoint(k)}><i style={{ background: colour(Math.max(...j.level)) }} />{NAMES[k]}</button>
            ))}</div>
            {!more && picked && <p><b>{joint && joints[joint] ? NAMES[picked] : `Lo que más trabaja: ${NAMES[picked].toLowerCase()}`}</b>, carga {word(Math.max(...joints[picked].level))}{kg ? ` con ${String(kg).replace('.', ',')} kg en total` : ''}.</p>}
            {!more && <button onClick={() => setMore(true)}>Ver detalle</button>}
            {more && picked && <p><b>{NAMES[picked]}:</b> carga {word(Math.max(...joints[picked].level))}. En el peor momento frena un giro de {Math.round(joints[picked].turn)} N·m, como si el peso quedara a {Math.round(joints[picked].lever * 100)} cm.
              {joints[picked].press && ` Dentro aprietan entre ${FIVE(joints[picked].press[0])} y ${FIVE(joints[picked].press[1])} kg (estimado).`}</p>}
            {more && <div className="scale" aria-hidden="true"><span>Menos carga</span><i /><span>Más carga</span></div>}
            {more && !compare && patternOf(ex.key) && <button onClick={() => setCompare(true)}>Comparar con parecidos</button>}
            {compare && <>
              <h3>{NAMES[picked]}: de menos a más giro</h3>
              {rows.map(r => <div className="meter wide-name" key={r.key}><span>{r.key === ex.key ? <b>{r.name}</b> : r.name}<small>{r.kg ? `${r.kg} kg` : 'sin peso'}</small></span><i style={{ width: `${r.turn / (rows.at(-1).turn || 1) * 100}%`, background: colour(r.top) }} /><b>{Math.round(r.turn)}</b></div>)}
              {waiting ? <p className="muted">Calculando…</p> : <p className="muted">Con los mismos kilos en todos, aunque en la práctica no se usen. Solo salen los que podemos calcular.</p>}
            </>}
            {more && <p className="muted">Calculado para {body} kg de peso corporal{mass ? '' : ' (pon el tuyo en Ajustes)'} y movimiento lento. Cuanto más fuerte se ve el color, más cerca está esa articulación de su momento de más carga. Rojo es más carga, no peligro: no dice si una articulación está mal. En brazos y piernas la escala de color es distinta.</p>}
          </>}
        </section>
      )}
    </>
  );
}
