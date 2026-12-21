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
import { playTickBeep, playFinishChime } from '../utils/sound';

const RPE_LEVELS = [
  { id: 'easy', label: 'Fácil', color: 'bg-emerald-500' },
  { id: 'right', label: 'Justo', color: 'bg-orange-500' },
  { id: 'hard', label: 'Muy duro', color: 'bg-rose-500' }
];

export default function GuidedWorkout({
  routineName,
  items,
  exercisesById,
  onToggleSet,
  onUpdateItem,
  onFinishWorkout,
  onClose
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [rpe, setRpe] = useState('right');

  const [restTotal, setRestTotal] = useState(90);
  const [restRemaining, setRestRemaining] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!restRunning) return;
    if (restRemaining <= 0) {
      setRestRunning(false);
      if (soundEnabled) playFinishChime();
      return;
    }
    const id = setInterval(() => {
      setRestRemaining((prev) => {
        const next = Math.max(0, prev - 1);
        if (soundEnabled && next > 0 && next <= 3) playTickBeep();
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restRunning, restRemaining, soundEnabled]);

  const safeIdx = Math.min(currentIdx, Math.max(0, items.length - 1));
  const currentItem = items[safeIdx];
  const exercise = currentItem ? exercisesById.get(currentItem.exerciseId) : null;

  if (!currentItem || !exercise) return null;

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
    onToggleSet(currentItem.exerciseId, sIdx);
    if (!wasDone) {
      const restSec = Number(currentItem.restSec) || 90;
      setRestTotal(restSec);
      setRestRemaining(restSec);
      setRestRunning(true);
    }
  };

  const handleFinish = () => {
    const summary = {
      id: `session-${Date.now()}`,
      dateISO: new Date().toISOString(),
      routineName: routineName || 'Mi Rutina',
      durationSec: elapsedSec,
      completedSets: completedSetsTotal,
      totalSets,
      rpe,
      muscles: Array.from(
        new Set(items.flatMap((it) => exercisesById.get(it.exerciseId)?.primaryMuscles || []))
      ),
      exercises: items.map((it) => {
        const ex = exercisesById.get(it.exerciseId);
        return {
          exerciseId: it.exerciseId,
          name: ex?.name || it.exerciseId,
          setsDone: (it.completedSets || []).filter(Boolean).length,
          setsPlanned: it.sets,
          reps: it.reps,
          weight: it.weight
        };
      })
    };
    onFinishWorkout(summary);
  };

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const ringProgress = restTotal > 0 ? restRemaining / restTotal : 0;
  const strokeDashoffset = circumference * (1 - ringProgress);

  return (
    <div className="fixed inset-0 z-50 bg-[#050507] flex flex-col overflow-hidden">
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
          <button
            onClick={() => setSoundEnabled((v) => !v)}
            className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-orange-500" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            onClick={onClose}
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
              {completedSetsTotal}/{totalSets} series · {progressPct}%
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
      <div className="flex-1 overflow-y-auto px-4 py-5 max-w-2xl w-full mx-auto flex flex-col gap-5">
        <div className="text-center">
          <span className="inline-block text-[10px] uppercase tracking-widest font-black px-3 py-0.5 rounded-full bg-orange-500/15 text-orange-400 border border-orange-500/30 mb-2">
            EN CURSO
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

        <VideoPlayer src={exercise.videoUrl} poster={exercise.posterUrl} title={exercise.name} />

        {/* Circular Rest Timer */}
        {restRemaining > 0 && (
          <div className="glass-card border-orange-500/40 rounded-3xl p-4 flex items-center justify-around gap-3">
            <button
              onClick={() => setRestRemaining((s) => Math.max(5, s - 15))}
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
                onClick={() => setRestRemaining((s) => s + 15)}
                className="px-3.5 py-2 rounded-full bg-zinc-900 border border-white/10 text-zinc-200 text-xs font-mono font-bold hover:bg-zinc-800 cursor-pointer flex items-center justify-center gap-0.5 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />15s
              </button>
              <div className="flex gap-1.5 justify-center">
                <button
                  onClick={() => setRestRunning((r) => !r)}
                  className="p-2 rounded-full bg-orange-500 text-black cursor-pointer"
                >
                  {restRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => {
                    setRestRunning(false);
                    setRestRemaining(0);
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

        {/* Set Logger */}
        <div className="glass-card rounded-3xl p-4 flex flex-col gap-2.5">
          <div className="grid grid-cols-12 text-[10px] uppercase tracking-widest text-zinc-500 font-bold px-2">
            <span className="col-span-2">Serie</span>
            <span className="col-span-4 text-center">Reps</span>
            <span className="col-span-4 text-center">Peso</span>
            <span className="col-span-2 text-right">Hecha</span>
          </div>

          {Array.from({ length: currentItem.sets }, (_, sIdx) => {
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
                    value={currentItem.reps}
                    onChange={(e) => onUpdateItem(currentItem.exerciseId, 'reps', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-zinc-900/90 border border-white/10 text-sm font-mono font-bold text-white text-center focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="col-span-4">
                  <input
                    type="text"
                    value={currentItem.weight}
                    onChange={(e) => onUpdateItem(currentItem.exerciseId, 'weight', e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-zinc-900/90 border border-white/10 text-sm font-mono font-bold text-white text-center focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="col-span-2 flex justify-end">
                  <button
                    onClick={() => handleSetClick(sIdx)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition active:scale-90 ${
                      done
                        ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/25'
                        : 'bg-zinc-800 hover:bg-orange-500 hover:text-black text-zinc-200'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>
                </div>
              </div>
            );
          })}

          <button
            onClick={() => onUpdateItem(currentItem.exerciseId, 'sets', currentItem.sets + 1)}
            className="mt-1 py-2.5 rounded-2xl border border-dashed border-white/15 hover:border-orange-500/50 text-xs font-bold text-orange-400 flex items-center justify-center gap-1 cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" /> Añadir serie
          </button>
        </div>

        {/* Effort / RPE */}
        <div className="glass-card rounded-2xl p-3.5 flex flex-col gap-2">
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

        {exercise.description && (
          <div className="glass-subtle rounded-2xl p-4">
            <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-orange-400 mb-1.5">
              CONSEJO TÉCNICO
            </h4>
            <p className="text-xs text-zinc-300 leading-relaxed">{exercise.description}</p>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="bg-black/90 backdrop-blur-xl border-t border-white/10 px-4 py-3 shrink-0">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2.5">
          <button
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            disabled={safeIdx === 0}
            className="px-4 py-3.5 rounded-full bg-zinc-900 border border-white/10 hover:bg-zinc-800 text-zinc-200 text-xs font-bold flex items-center gap-1 disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>

          {safeIdx < items.length - 1 ? (
            <button
              onClick={() => setCurrentIdx((i) => Math.min(items.length - 1, i + 1))}
              className="flex-1 py-3.5 px-5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 ember-glow hover:brightness-110 text-black text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition"
            >
              Siguiente ejercicio <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              className="flex-1 py-3.5 px-5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/30 active:scale-[0.98] transition"
            >
              <Trophy className="w-4 h-4" /> Finalizar y guardar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
