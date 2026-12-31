import React, { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw, Sparkles } from 'lucide-react';
import { generate, goals, localDay, weekFor } from '../utils/training.mjs';

export default function Planner({ exercises, equipment, history, routines, plan, onPlan, onOpen, onCreate, initialDate }) {
  const [day, select] = useState(initialDate);
  const [goal, choose] = useState(goals[0]);
  const [minutes, setMinutes] = useState(30);
  const [variant, vary] = useState(0);
  const week = weekFor(day);
  const byId = new Map(exercises.map(ex => [ex.id, ex]));
  const routine = routines.find(r => r.id === plan[day]);
  const trained = new Set(history.map(s => localDay(new Date(s.dateISO))));
  const items = generate({ exercises, equipment, history, goal, minutes, variant });
  const shift = delta => {
    const d = new Date(day + 'T12:00');
    d.setDate(d.getDate() + delta);
    select(localDay(d));
  };
  const formatted = new Date(day + 'T12:00').toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'});
  return <section className="studio">
    <h2>Plan semanal</h2>
    <div className="panel">
      <div className="row">
        <button aria-label="Semana anterior" onClick={() => shift(-7)}><ChevronLeft/></button>
        <button onClick={() => select(localDay())}>Hoy</button>
        <input aria-label="Fecha del plan" type="date" value={day} onChange={e => e.target.value && select(e.target.value)}/>
        <button aria-label="Semana siguiente" onClick={() => shift(7)}><ChevronRight/></button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {week.map((date,i) => <button key={date} aria-label={date} aria-pressed={day === date} onClick={() => select(date)}>
          <span className="block text-xs">{'LMXJVSD'[i]}</span>
          <strong className="block text-base">{date.slice(-2)}</strong>
          <span className={'block mx-auto size-1.5 rounded-full ' + (trained.has(date) ? 'bg-emerald-400' : plan[date] ? 'bg-orange-400' : 'bg-zinc-700')}/>
        </button>)}
      </div>
      <p><span className="text-orange-400">●</span> Planificado &nbsp; <span className="text-emerald-400">●</span> Entrenado</p>
      <label>Rutina del {formatted}
        <select value={routine?.id || ''} onChange={e => onPlan(day, e.target.value)}>
          <option value="">Descanso / sin asignar</option>
          {routines.filter(r => r.items.length).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </label>
      {routine && <button className="action" onClick={() => onOpen(routine.id)}>Abrir rutina</button>}
    </div>
    <div className="panel">
      <h3><Sparkles size={20}/> Generar entrenamiento</h3>
      <div className="grid grid-cols-2 gap-3">
        <label>Objetivo<select value={goal} onChange={e => {choose(e.target.value); vary(0);}}>
          {goals.map(name => <option key={name}>{name}</option>)}</select></label>
        <label>Tiempo disponible<select value={minutes} onChange={e => setMinutes(Number(e.target.value))}>
          {[15,20,30,45,60].map(n => <option key={n} value={n}>{n} min</option>)}</select></label>
      </div>
      <p>Usamos tu equipo y damos prioridad a músculos sin trabajo registrado en las últimas 48 h. El tiempo es aproximado. Ajusta la carga antes de empezar.</p>
      {['HIIT','Híbrido','Circuito funcional'].includes(goal) && <p>Completa una serie por estación y pulsa «Otra estación» para alternarlas hasta terminar.</p>}
      {items.length ? <>
        {items.map(item => <div key={item.exerciseId} className="row border-t border-white/10 pt-3">
          <div className="min-w-0"><strong>{byId.get(item.exerciseId).name}</strong><p>{byId.get(item.exerciseId).equipmentEs.join(' · ')}</p></div>
          <b className="shrink-0 text-orange-300">{item.sets} × {item.reps}</b>
        </div>)}
        <button onClick={() => vary(variant + 1)}><RefreshCw size={15}/> Otra combinación</button>
        <button className="action" onClick={() => onCreate(day, goal, minutes, items)}><CalendarDays size={17}/> Crear y asignar al {formatted}</button>
      </> : <p>Falta material para esta modalidad. Cambia el objetivo o revisa Mi equipo.</p>}
    </div>
  </section>;
}
