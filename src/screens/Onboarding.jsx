import React, { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Chips, useBack } from '../ui.jsx';
import { EquipGrid } from './Gear.jsx';
import { PRESETS, canDo } from '../lib/equipment.mjs';
import { MARKS } from '../lib/progression.mjs';
import { GEAR, parseWeights } from '../lib/plates.mjs';
import { ZONES, generate, screening } from '../lib/generator.mjs';

export default function Onboarding({ exercises, initial, hasPlan, onDone, onSkip, from = 0 }) {
  const [step, setStep] = useState(from);
  const [p, setP] = useState(initial ?? { owned: PRESETS.cuerpo.items, level: 'principiante', goal: 'musculo', days: 3, minutes: 45, age: '', symptoms: false, condition: false, active: false, pregnant: false, clearance: false });
  const [text, setText] = useState(null);
  const mark = (k, patch) => set({ marks: { ...p.marks, [k]: { ...p.marks?.[k], ...patch } } });
  const set = patch => setP(old => ({ ...old, ...patch }));
  useBack(() => (step ? setStep(step - 1) : onSkip()));
  const count = Object.values(exercises).filter(e => canDo(e, p.owned)).length;
  const blocked = screening({ ...p, age: Number(p.age) || 0 });

  const kilos = Number(p.weight) >= 30 && Number(p.weight) <= 300;
  const zones = p.zones ?? [], answered = Boolean(initial) || p.zones !== undefined;
  const lack = !p.age ? 'Escribe tu edad para seguir.' : !kilos ? 'Escribe un peso entre 30 y 300 kg.' : !answered ? 'Di si te molesta alguna zona, o marca «Nada».' : '';
  // Si ha tocado algo de lo que depende la rutina, lo principal es rehacerla.
  const redo = hasPlan && !blocked && initial && ['days', 'minutes', 'goal', 'level', 'owned'].some(k => String(p[k]) !== String(initial[k]));
  const finish = (keep = false) => {
    if (keep) return onDone({ ...p, blocked }, null);
    if (blocked) return onDone({ ...p, blocked }, null);
    onDone({ ...p, blocked: null }, generate({ exercises, ...p }));
  };

  return (
    <div className="page">
      <header className="bar">
        <button className="icon" onClick={() => (step ? setStep(step - 1) : onSkip())} aria-label="Volver"><ChevronLeft /></button>
        <span className="muted">Paso {step + 1} de 3</span>
        <button className="link" onClick={onSkip}>Decidir luego</button>
      </header>
      <main key={step}>
        {step === 0 && <>
          {!initial && <><h1>Tu entreno, a tu medida</h1><p className="muted">Rutina con tu material, técnica en 3D y comidas para tu objetivo. Sin registro: todo se queda en tu móvil. Son tres pasos.</p></>}
          {initial ? <h1>¿Con qué entrenas?</h1> : <h3>¿Con qué entrenas?</h3>}
          <Chips wrap label="Atajos" options={Object.entries(PRESETS).map(([k, v]) => [k, v.name])}
            value={Object.keys(PRESETS).find(k => String(PRESETS[k].items) === String(p.owned))} onChange={k => set({ owned: PRESETS[k].items })} />
          <EquipGrid owned={p.owned} onChange={owned => set({ owned })} />
        </>}
        {step === 1 && <>
          <h1>Tu objetivo</h1>
          <Chips wrap label="Objetivo" value={p.goal} onChange={goal => set({ goal })} options={[['musculo', 'Músculo'], ['fuerza', 'Fuerza'], ['salud', 'Salud general'], ['grasa', 'Perder grasa']]} />
          <h3>Nivel</h3>
          <Chips wrap label="Nivel" value={p.level} onChange={level => set({ level })} options={[['principiante', 'Menos de 6 meses'], ['intermedio', '6 meses a 2 años'], ['avanzado', 'Más de 2 años']]} />
          <h3>Días por semana</h3>
          <Chips label="Días" value={p.days} onChange={days => set({ days })} options={[1, 2, 3, 4, 5, 6].map(n => [n, String(n)])} />
          {p.days >= 5 && p.level === 'principiante' && <p className="muted">Con menos de 6 meses de práctica te preparo 4 días.</p>}
          {p.days >= 4 && p.level === 'principiante' && <p className="muted">La guía de la ACSM aconseja 2 o 3 días a quien empieza.</p>}
          <h3>Minutos por sesión</h3>
          <Chips label="Minutos" value={p.minutes} onChange={minutes => set({ minutes })} options={[20, 30, 45, 60].map(n => [n, `${n} min`])} />
          {p.owned.includes('Dumbbell') && <label className="field"><h3>¿Qué mancuernas tienes? (kg)</h3>
            <input placeholder="Por ejemplo: 4 6 8 10" value={text ?? (p.gear?.dumbbells ?? []).join(' ').replaceAll('.', ',')} onChange={e => { setText(e.target.value); set({ gear: { ...GEAR, ...p.gear, dumbbells: parseWeights(e.target.value) } }); }} />
            {p.gear?.dumbbells?.length > 0 && <small className="hot">Tienes de: {p.gear.dumbbells.map(n => `${String(n).replace('.', ',')} kg`).join(', ')}</small>}
            <small>Así solo te propongo pesos que tienes. Si están todos, como en un gimnasio, déjalo vacío.</small></label>}
          {p.level !== 'principiante' && p.owned.includes('Barbell') && <>
            <h3>¿Con cuánto entrenas? (opcional)</h3>
            <p className="muted">Una serie buena reciente. Sin esto empiezo muy ligero.</p>
            {MARKS.map(([k, name]) => <div className="mark" key={k}><span>{name}</span>
              <label><input aria-label={`${name}, kilos`} inputMode="decimal" value={p.marks?.[k]?.kg ?? ''} onChange={e => { const kg = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); if (!(Number(kg) > 400)) mark(k, { kg }); }} />kg ×</label>
              <label><input aria-label={`${name}, repeticiones`} inputMode="numeric" value={p.marks?.[k]?.reps ?? ''} onChange={e => mark(k, { reps: e.target.value.replace(/\D/g, '').slice(0, 2) })} />reps</label></div>)}
          </>}
        </>}
        {step === 2 && <>
          <h1>Sobre ti</h1>
          <label className="field">Tu edad<input inputMode="numeric" value={p.age} onChange={e => set({ age: e.target.value.replace(/\D/g, '') })} /></label>
          <label className="field">Tu peso, en kg<input inputMode="decimal" value={p.weight ?? ''} onChange={e => set({ weight: e.target.value.replace(',', '.').replace(/[^\d.]/g, '') })} /></label>
          <p className="muted">Sirve para calcular la carga en tus articulaciones y tu plan de comidas. No sale de este dispositivo.</p>
          <h3>¿Tienes alguna molestia crónica o de hace tiempo?</h3>
          <p className="muted">Afecta a toda la rutina. Si un día te duele algo, lo dices ese día en «Hoy».</p>
          <Chips wrap label="Zona que molesta" value={zones.length ? zones : answered ? ['nada'] : []} onChange={z => set({ zones: z === 'nada' ? [] : zones.includes(z) ? zones.filter(x => x !== z) : [...zones, z] })} options={[['nada', 'Nada'], ...Object.entries(ZONES)]} />
          {p.zones?.length > 0 && <p className="muted">La rutina nueva evitará los ejercicios que más la cargan. Si el dolor es nuevo, punzante, con hinchazón u hormigueo, consulta antes.</p>}
          <h3>Marca lo que te pase</h3>
          {[['symptoms', 'Tengo dolor en el pecho, mareos, desmayos, ahogo con poco esfuerzo, palpitaciones o tobillos hinchados'],
            ['condition', 'Tengo una enfermedad del corazón, diabetes o del riñón'],
            ['active', 'Ya hago ejercicio con regularidad'],
            ['pregnant', 'Estoy embarazada'],
            ['recent', 'Me han operado, he dado a luz o me he lesionado hace poco'],
            ['frail', 'Me caigo a veces o me siento frágil'],
            ['clearance', 'Tengo permiso médico para hacer ejercicio']].map(([k, text]) => (
            <label key={k} className="check"><input type="checkbox" checked={Boolean(p[k])} onChange={e => set({ [k]: e.target.checked })} />{text}</label>
          ))}
          {p.frail && <p className="warn">Entrena con alguien delante o con supervisión, y con un apoyo cerca.</p>}
          {Number(p.age) >= 65 && <p className="muted">Te preparo 3 días como mucho, con pesos ligeros y ejercicios de equilibrio.</p>}
          {p.pregnant && p.clearance && <p className="warn">Esfuerzo moderado y sin aguantar la respiración. Para y consulta si hay sangrado, pérdida de líquido, dolor en el pecho, mareo, falta de aire que no se pasa, contracciones dolorosas o dolor en la pantorrilla.</p>}
        </>}
      </main>
      <footer className="foot">
        {step < 2
          ? <button className="primary" onClick={() => setStep(step + 1)}>Seguir{step === 0 ? ` · puedes hacer ${count} ejercicios` : ''}</button>
          : <>
            {p.age && blocked && <p className="warn" role="alert">{blocked}</p>}
            {lack && <p className="muted">{lack}</p>}
            {redo && <p className="muted">Has cambiado algo de tu rutina: hay que rehacerla para que se note.</p>}
            {hasPlan && !redo && <button className="primary" disabled={Boolean(lack)} onClick={() => finish(true)}>Guardar datos</button>}
            {!(hasPlan && blocked) && <button className={hasPlan && !redo ? 'wide' : 'primary'} disabled={Boolean(lack)} onClick={() => finish()}>{hasPlan ? 'Guardar y rehacer la rutina' : blocked && p.age ? 'Entrar sin plan' : 'Crear mi rutina'}</button>}
            {redo && <button className="wide" disabled={Boolean(lack)} onClick={() => finish(true)}>Guardar y seguir con la rutina de ahora</button>}
          </>}
      </footer>
    </div>
  );
}
