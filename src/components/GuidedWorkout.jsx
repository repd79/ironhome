import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  SkipForward,
  Volume2,
  VolumeX,
  Trophy,
  Plus,
  Minus,
  Flame
} from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import useCountdown from '../utils/useCountdown';
import { describeSet, loggedWork, previousSets, setValues } from '../utils/workout.mjs';

const RPE_LEVELS = [
  { id: 'easy', label: 'Fácil', color: 'bg-emerald-500' },
  { id: 'right', label: 'Justo', color: 'bg-orange-500' },
  { id: 'hard', label: 'Muy duro', color: 'bg-rose-500' }
];

export default function GuidedWorkout({
  circuit,
  initialElapsed,
  history,
  routineName,
  items,
  exercisesById,
  onToggleSet,
  onUpdateItem,
  onFinishWorkout,
  onClose
}) {
  const [currentIdx, setCurrentIdx] = useState(() => Math.max(0, items.findIndex(it => it.completedSets.some(done => !done))));
  const [elapsedSec, setElapsedSec] = useState(initialElapsed);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [focus, setFocus] = useState(false);
  const [rpe, setRpe] = useState('right');

  const work = useCountdown(soundEnabled, true);
  const rest = useCountdown(soundEnabled, true);
  const { total: restTotal, remaining: restRemaining, running: restRunning } = rest;
  const [started] = useState(() => Date.now() - initialElapsed * 1000);
  useEffect(() => {
    const id = setInterval(() => setElapsedSec(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(id);
  }, [started]);

  const safeIdx = Math.min(currentIdx, Math.max(0, items.length - 1));
  const currentItem = items[safeIdx];
  const exercise = exercisesById.get(currentItem?.exerciseId) ?? {
    name: 'Ejercicio fuera del catálogo', primaryMusclesEs: [], equipmentEs: []
  };

  if (!currentItem) return null;
  const cardio = currentItem.kind === 'cardio';
  const previous = previousSets(history, currentItem.exerciseId, currentItem.kind);
  const updateEntry = (index, patch) => {
    const entries = [...(currentItem.entries || [])];
    entries[index] = { ...entries[index], ...patch };
    onUpdateItem(currentItem.exerciseId, 'entries', entries);
  };

  const totalSets = items.reduce((acc, it) => acc + (it.sets || 0), 0);
  const completedSetsTotal = items.reduce(
    (acc, it) => acc + (it.completedSets || []).filter(Boolean).length,
    0
  );
  const progressPct = totalSets > 0 ? Math.round((completedSetsTotal / totalSets) * 100) : 0;

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const handleSetClick = (sIdx) => {
    const wasDone = currentItem.completedSets?.[sIdx] || false;
    work.start(0);
    onToggleSet(currentItem.exerciseId, sIdx);
    rest.start(wasDone || completedSetsTotal + 1 === totalSets ? 0 : Number(currentItem.restSec ?? 90));
  };

  const upcoming = currentItem.completedSets.findIndex(done => !done);
  const target = upcoming < 0 ? '' : setValues(currentItem, upcoming).reps;
  const timed = /^(\d+)\s*(s|min)$/i.exec(String(target).trim());
  const nextStation = Array.from({ length: items.length - 1 }, (_,i) => (safeIdx + 1 + i) % items.length)
    .find(index => items[index].completedSets.some(done => !done));
  const moveTo = index => {
    work.start(0);
    setCurrentIdx(index);
  };
  const handleFinish = () => {
    if (!completedSetsTotal) return;
    if (completedSetsTotal < totalSets && !window.confirm('Has completado ' + completedSetsTotal + ' de ' + totalSets + ' series. ¿Guardar solo las realizadas?')) return;
    const summary = {
      id: `session-${Date.now()}`,
      dateISO: new Date().toISOString(),
      routineName: routineName || 'Mi Rutina',
      durationSec: elapsedSec,
      completedSets: completedSetsTotal,
      totalSets,
      rpe,
      ...loggedWork(items, exercisesById)
    };
    onFinishWorkout(summary);
  };

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const ringProgress = restTotal > 0 ? restRemaining / restTotal : 0;
  const strokeDashoffset = circumference * (1 - ringProgress);

  return (
    <div role="dialog" aria-modal="true" aria-label="Entrenamiento guiado" className="pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] fixed inset-0 z-50 bg-[#050507] flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="bg-black/80 backdrop-blur-xl border-b border-white/8 px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="px-3 py-1 rounded-full bg-zinc-900 border border-white/10 text-xs font-mono font-bold text-white flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-500" />
            {formatTime(elapsedSec)}
          </div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-zinc-200 truncate">
            {routineName}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button aria-label="Modo simple" onClick={() => setFocus(v => !v)} aria-pressed={focus} className="p-2 rounded-full bg-zinc-900 text-orange-300 font-bold text-xs">
            {focus ? 'Ver todo' : 'Simple'}
          </button>
          <button
            aria-label="Sonido" aria-pressed={soundEnabled} onClick={() => setSoundEnabled((v) => !v)}
            className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-orange-500" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            aria-label="Cerrar entrenamiento" onClick={() => onClose(completedSetsTotal ? elapsedSec : 0)}
            className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Slim Progress Line */}
      <div className="px-4 py-2 bg-black border-b border-white/5 shrink-0">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1.5">
            <span>
              Ejercicio <strong className="text-white">{safeIdx + 1}</strong> de {items.length}
            </span>
            <span className="font-mono text-orange-400 font-bold">
              {completedSetsTotal}/{totalSets} series · {restRemaining > 0 ? 'Descanso ' + formatTime(restRemaining) : progressPct + '%'}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-rose-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div key={safeIdx} className={(focus ? 'focus-session ' : '') + 'flex-1 overflow-y-auto [&>*]:shrink-0 px-4 py-5 max-w-3xl w-full mx-auto flex flex-col gap-5'}>
        <div className="text-center">
          <span className="inline-block text-[10px] uppercase tracking-widest font-black px-3 py-0.5 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/30 mb-2">
            {circuit ? 'CIRCUITO' : 'EN CURSO'}
          </span>
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-white leading-none">
            {exercise.name}
          </h3>
          <div className="flex flex-wrap justify-center gap-1.5 mt-2.5">
            {exercise.primaryMusclesEs.map((m) => (
              <span
                key={m}
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25"
              >
                {m}
              </span>
            ))}
            {exercise.equipmentEs.map((eq) => (
              <span
                key={eq}
                className="text-[11px] px-2.5 py-0.5 rounded-full bg-zinc-900 text-zinc-300 border border-white/10"
              >
                {eq}
              </span>
            ))}
          </div>
        </div>

        {!focus && exercise.videoUrl && <VideoPlayer src={exercise.videoUrl} poster={exercise.posterUrl} title={exercise.name} />}

        {/* Circular Rest Timer */}
        {restRemaining > 0 && (
          <div className="glass-card border-orange-500/40 rounded-3xl p-4 flex items-center justify-around gap-3">
            <button
              onClick={() => rest.adjust(-15)}
              className="px-3.5 py-2.5 rounded-full bg-zinc-900 border border-white/10 text-zinc-200 text-xs font-mono font-bold hover:bg-zinc-800 cursor-pointer flex items-center gap-0.5 active:scale-95"
            >
              <Minus className="w-3.5 h-3.5" />15s
            </button>

            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r={radius} fill="none" stroke="#1f1f27" strokeWidth="6" />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#f97316"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[9px] uppercase tracking-widest text-orange-400 font-bold">Descanso</span>
                <span className="text-2xl font-mono font-black text-white leading-none mt-0.5">
                  {formatTime(restRemaining)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => rest.adjust(15)}
                className="px-3.5 py-2 rounded-full bg-zinc-900 border border-white/10 text-zinc-200 text-xs font-mono font-bold hover:bg-zinc-800 cursor-pointer flex items-center justify-center gap-0.5 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />15s
              </button>
              <div className="flex gap-1.5 justify-center">
                <button
                  aria-label={restRunning ? "Pausar descanso" : "Reanudar descanso"} onClick={rest.toggle}
                  className="p-2 rounded-full bg-orange-500 text-black cursor-pointer"
                >
                  {restRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => {
                    rest.start(0);
                  }}
                  className="p-2 rounded-full bg-zinc-800 text-zinc-200 cursor-pointer"
                  title="Saltar descanso"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {timed && <div className="flex items-center justify-center gap-3">
          <button className="rounded-full bg-orange-400 text-black px-5 py-3 font-bold" onClick={() => {
            if (work.remaining) work.toggle();
            else {
              rest.start(0);
              work.start(Number(timed[1]) * (timed[2].toLowerCase() === 'min' ? 60 : 1));
            }
          }}>
            {work.remaining ? (work.running ? 'Pausar ' : 'Continuar ') + formatTime(work.remaining) : 'Iniciar ' + target}
          </button>
          {work.remaining > 0 && <button className="text-sm underline" onClick={() => work.start(0)}>Reiniciar</button>}
        </div>}
        {/* Set Logger */}
        <div className="glass-card rounded-3xl p-4 flex flex-col gap-2.5">
          <div className="grid grid-cols-12 text-[10px] uppercase tracking-widest text-zinc-500 font-bold px-2">
            <span className="col-span-2">Serie</span>
            <span className="col-span-4 text-center">{cardio || timed ? 'Tiempo' : 'Reps'}</span>
            <span className="col-span-4 text-center">{cardio ? 'Distancia' : 'Carga'}</span>
            <span className="col-span-2 text-right">Hecha</span>
          </div>

          {Array.from({ length: currentItem.sets }, (_, sIdx) => {
            const values = setValues(currentItem, sIdx);
            const last = previous.find(entry => entry.index === sIdx);
            const done = currentItem.completedSets?.[sIdx] || false;
            return (
              <div
                key={sIdx}
                className={`grid grid-cols-12 items-center gap-2 p-2 rounded-2xl border transition ${
                  done
                    ? 'bg-emerald-500/12 border-emerald-500/35'
                    : 'bg-black/45 border-white/6'
                }`}
              >
                <div className="col-span-2 pl-1">
                  <span
                    className={`w-7 h-7 rounded-full font-mono text-xs font-black flex items-center justify-center ${
                      done ? 'bg-emerald-500 text-black' : 'bg-orange-500/20 text-orange-400'
                    }`}
                  >
                    {sIdx + 1}
                  </span>
                </div>
                <div className="col-span-4">
                  <input
                    type="text"
                    placeholder={cardio ? "15 min" : ""} aria-label={(cardio ? "Tiempo serie " : "Repeticiones serie ") + (sIdx + 1)} value={values.reps}
                    onChange={(e) => updateEntry(sIdx, { reps: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-zinc-900/90 border border-white/10 text-sm font-mono font-bold text-white text-center focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="col-span-4">
                  <input
                    type="text"
                    placeholder={cardio ? "3 km" : ""} aria-label={(cardio ? "Distancia serie " : "Peso serie ") + (sIdx + 1)} value={values.weight}
                    onChange={(e) => updateEntry(sIdx, { weight: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-zinc-900/90 border border-white/10 text-sm font-mono font-bold text-white text-center focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="col-span-2 flex justify-end">
                  <button
                    aria-label={"Completar serie " + (sIdx + 1)} aria-pressed={done} onClick={() => handleSetClick(sIdx)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition active:scale-90 ${
                      done
                        ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/25'
                        : 'bg-zinc-800 hover:bg-orange-500 hover:text-black text-zinc-200'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>
                </div>
                {last && (
                  <button className="col-span-full flex justify-between items-center px-2 py-2 text-xs text-zinc-300 border-t border-white/10"
                    onClick={() => updateEntry(sIdx, { reps: last.reps, weight: last.weight })}>
                    <span>Anterior · {describeSet(last, currentItem.kind)}</span>
                    <span className="font-bold text-orange-400">Usar</span>
                  </button>
                )}
              </div>
            );
          })}

          <button
            disabled={currentItem.sets >= 10} hidden={currentItem.sets >= 10} onClick={() => onUpdateItem(currentItem.exerciseId, 'sets', currentItem.sets + 1)}
            className="mt-1 py-2.5 rounded-2xl border border-dashed border-white/15 hover:border-orange-500/50 text-xs font-bold text-orange-400 flex items-center justify-center gap-1 cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" /> Añadir serie
          </button>
        </div>

        {/* Effort / RPE */}
        <div hidden={focus} className="glass-card rounded-2xl p-3.5 flex flex-col gap-2">
          <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold text-center">
            Sensación de esfuerzo
          </span>
          <div className="grid grid-cols-3 gap-2">
            {RPE_LEVELS.map((lvl) => (
              <button
                key={lvl.id}
                onClick={() => setRpe(lvl.id)}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer transition border ${
                  rpe === lvl.id
                    ? `${lvl.color} text-black border-transparent`
                    : 'bg-black/40 text-zinc-400 border-white/8 hover:text-white'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>

        {!focus && exercise.description && (
          <div className="glass-subtle rounded-2xl p-4">
            <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-orange-400 mb-1.5">
              CONSEJO TÉCNICO
            </h4>
            <p className="text-xs text-zinc-300 leading-relaxed">{exercise.description}</p>
          </div>
        )}
      </div>

      {completedSetsTotal > 0 && (circuit ? nextStation != null : safeIdx < items.length - 1) && (
        <button onClick={handleFinish} className="py-2 text-sm text-emerald-300 font-semibold">Finalizar sesión</button>
      )}
      {/* Bottom Controls */}
      <div className="bg-black/90 backdrop-blur-xl border-t border-white/10 px-4 py-3 shrink-0">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2.5">
          <button
            onClick={() => moveTo(safeIdx - 1)}
            disabled={safeIdx === 0}
            className="px-4 py-3.5 rounded-full bg-zinc-900 border border-white/10 hover:bg-zinc-800 text-zinc-200 text-xs font-bold flex items-center gap-1 disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>

          {(circuit ? nextStation != null : safeIdx < items.length - 1) ? (
            <button
              onClick={() => moveTo(circuit ? nextStation : safeIdx + 1)}
              className="flex-1 py-3.5 px-5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 ember-glow hover:brightness-110 text-black text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition"
            >
              {circuit ? "Otra estación" : "Siguiente ejercicio"} <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              disabled={!completedSetsTotal} onClick={handleFinish}
              className="disabled:opacity-50 flex-1 py-3.5 px-5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/30 active:scale-[0.98] transition"
            >
              <Trophy className="w-4 h-4" /> {completedSetsTotal ? 'Guardar sesión' : 'Marca una serie'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
