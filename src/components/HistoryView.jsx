import React, { useMemo, useState } from 'react';
import { Flame, Calendar, CheckCircle2, Clock, Trash2, Trophy, Calculator, RotateCw, Activity } from 'lucide-react';
import { describeSet } from '../utils/workout.mjs';
import Progress from './Progress';
import MuscleMap from './MuscleMap';
import { MUSCLE_ES_FALLBACK } from '../data/muscles';

const DAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const TOTAL_MAJOR_MUSCLES = Object.keys(MUSCLE_ES_FALLBACK).length;

function toLocalDateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function HistoryView({
  history, measurements, saveMeasurements, backup,
  muscleLabelsEs = MUSCLE_ES_FALLBACK,
  onSelectMuscleFromBody,
  onDeleteSession,
  onClearHistory
}) {
  const [subTab, setSubTab] = useState('recovery'); // 'recovery' | '1rm' | 'log'
  const [bodySide, setBodySide] = useState('front');
  const [rmWeight, setRmWeight] = useState(40);
  const [rmReps, setRmReps] = useState(8);

  const trainedDaysSet = useMemo(() => {
    const s = new Set();
    history.forEach((h) => s.add(toLocalDateKey(h.dateISO)));
    return s;
  }, [history]);

  const recoveryInfo = useMemo(() => {
    if (history.length === 0) {
      return { daysSince: null, fatigued: [], recovering: [], freshCount: TOTAL_MAJOR_MUSCLES };
    }
    const now = Date.now();
    const latestMs = new Date(history[0].dateISO).getTime();
    const daysSince = Math.max(0, Math.floor((now - latestMs) / (1000 * 60 * 60 * 24)));

    const fatiguedSet = new Set();
    const recoveringSet = new Set();

    history.forEach((session) => {
      const hoursAgo = (now - new Date(session.dateISO).getTime()) / (1000 * 60 * 60);
      const muscles = session.muscles || [];
      if (hoursAgo <= 48) {
        muscles.forEach((m) => fatiguedSet.add(m));
      } else if (hoursAgo <= 96) {
        muscles.forEach((m) => {
          if (!fatiguedSet.has(m)) recoveringSet.add(m);
        });
      }
    });

    fatiguedSet.forEach(m => recoveringSet.delete(m));
    const freshCount = Object.keys(MUSCLE_ES_FALLBACK).filter(m => !fatiguedSet.has(m) && !recoveringSet.has(m)).length;
    return {
      daysSince,
      fatigued: Array.from(fatiguedSet),
      recovering: Array.from(recoveringSet),
      freshCount
    };
  }, [history]);

  const currentWeekDays = useMemo(() => {
    const now = new Date();
    const dayOfWeek = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek);

    return DAY_LABELS.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const key = toLocalDateKey(d);
      const todayKey = toLocalDateKey(now);
      return {
        label,
        dayNum: d.getDate(),
        key,
        isToday: key === todayKey,
        trained: trainedDaysSet.has(key)
      };
    });
  }, [trainedDaysSet]);

  const streak = useMemo(() => {
    let count = 0;
    const cursor = new Date();
    if (!trainedDaysSet.has(toLocalDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (trainedDaysSet.has(toLocalDateKey(cursor))) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [trainedDaysSet]);

  const totalSets = history.reduce((acc, h) => acc + (h.completedSets || 0), 0);

  const estimated1RM = useMemo(() => {
    const w = Number(rmWeight) || 0;
    const r = Number(rmReps) || 1;
    if (r <= 1) return Math.round(w);
    return Math.round(w * (1 + r / 30));
  }, [rmWeight, rmReps]);

  const formatDuration = (sec) => `${Math.max(1, Math.round((sec || 0) / 60))} min`;

  return (
    <div className="flex flex-col gap-5">
      {/* Header + Segmented Pill Control */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
            TU CUERPO Y PROGRESO
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Recuperación muscular, rachas y cálculo de fuerza máxima
          </p>
        </div>

        <div className="grid grid-cols-2 lg:flex gap-1 bg-zinc-950 p-1 rounded-2xl border border-white/10">
          {[
            { id: 'recovery', label: 'Recuperación', icon: Activity },
            { id: 'progress', label: 'Progreso', icon: Trophy },
            { id: '1rm', label: '1RM', icon: Calculator },
            { id: 'log', label: `Historial (${history.length})`, icon: Calendar }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  active ? 'bg-orange-500 text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'progress' && <Progress history={history} measurements={measurements} save={saveMeasurements}>{backup}</Progress>}
      {/* === SUBTAB: RECOVERY BODY MAP (Fitbod style) === */}
      {subTab === 'recovery' && (
        <>
          <div className="glass-card rounded-3xl p-6 flex flex-col items-center gap-5 relative overflow-hidden">
            <div className="w-full grid grid-cols-2 gap-4 text-center">
              <div className="bg-black/45 border border-white/8 rounded-2xl p-4">
                <div className="font-display text-5xl font-extrabold text-white leading-none">
                  {recoveryInfo.daysSince === null ? '—' : recoveryInfo.daysSince}
                </div>
                <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold mt-1.5">
                  Días desde último entreno
                </div>
              </div>
              <div className="bg-black/45 border border-white/8 rounded-2xl p-4">
                <div className="font-display text-5xl font-extrabold text-orange-400 leading-none">
                  {recoveryInfo.freshCount}
                </div>
                <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold mt-1.5">
                  Grupos sin entrenar en 96 h
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center py-2">
              <MuscleMap
                primaryMuscles={recoveryInfo.fatigued}
                secondaryMuscles={recoveryInfo.recovering}
                palette="recovery"
                singleSide={bodySide}
                scale={1.12}
                onSelectMuscle={onSelectMuscleFromBody}
              />
              <button
                onClick={() => setBodySide((s) => (s === 'front' ? 'back' : 'front'))}
                className="mt-4 px-4 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-white/12 text-xs font-bold text-zinc-100 flex items-center gap-2 cursor-pointer transition active:scale-95"
              >
                <RotateCw className="w-3.5 h-3.5 text-orange-400" />
                {bodySide === 'front' ? 'Girar a vista trasera' : 'Girar a vista frontal'}
              </button>
            </div>

            {recoveryInfo.fatigued.length + recoveryInfo.recovering.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-1.5">
                {recoveryInfo.fatigued.map((m) => (
                  <span
                    key={m}
                    className="text-[11px] font-bold px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30"
                  >
                    {muscleLabelsEs[m] || m} · últimas 48 h
                  </span>
                ))}
                {recoveryInfo.recovering.map(m => (
                  <span key={m} className="text-[11px] font-bold px-3 py-1 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    {muscleLabelsEs[m] || m} · 48–96 h
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 text-center max-w-sm">
                Toca un músculo para ver sus ejercicios. El mapa destaca los grupos registrados en las últimas 96 horas.
              </p>
            )}
          </div>

          {/* Compact Stats Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="glass-card rounded-2xl p-4 flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-500" /> Racha
              </span>
              <span className="font-display text-3xl font-extrabold text-white leading-none mt-1">
                {streak} <span className="font-sans text-xs text-zinc-400 font-medium">días</span>
              </span>
            </div>

            <div className="glass-card rounded-2xl p-4 flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400" /> Sesiones
              </span>
              <span className="font-display text-3xl font-extrabold text-white leading-none mt-1">
                {history.length}
              </span>
            </div>

            <div className="glass-card rounded-2xl p-4 flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Series
              </span>
              <span className="font-display text-3xl font-extrabold text-white leading-none mt-1">
                {totalSets}
              </span>
            </div>
          </div>
        </>
      )}

      {/* === SUBTAB: 1RM CALCULATOR === */}
      {subTab === '1rm' && (
        <div className="glass-card rounded-3xl p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-orange-400 font-bold">
                Estimación de fuerza máxima (Epley)
              </span>
              <h3 className="font-display text-2xl font-extrabold uppercase text-white mt-0.5">
                CALCULADORA 1RM
              </h3>
            </div>
            <div className="text-right">
              <div className="font-display text-5xl font-extrabold text-orange-400 leading-none">
                {estimated1RM} <span className="text-xl text-zinc-400">kg</span>
              </div>
              <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mt-1">
                1 Rep Máxima
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 bg-black/40 border border-white/10 rounded-2xl p-3.5">
              <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Peso levantado (kg)</span>
              <input
                type="number"
                min={1}
                value={rmWeight}
                onChange={(e) => setRmWeight(e.target.value)}
                className="bg-transparent text-2xl font-mono font-extrabold text-white focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 bg-black/40 border border-white/10 rounded-2xl p-3.5">
              <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Repeticiones</span>
              <input
                type="number"
                min={1}
                max={30}
                value={rmReps}
                onChange={(e) => setRmReps(e.target.value)}
                className="bg-transparent text-2xl font-mono font-extrabold text-white focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { pct: 95, reps: '2 reps · Fuerza' },
              { pct: 85, reps: '6 reps · Fuerza' },
              { pct: 75, reps: '10 reps · Hipertrofia' },
              { pct: 65, reps: '15 reps · Resistencia' }
            ].map((row) => (
              <div key={row.pct} className="bg-black/45 rounded-2xl p-3.5 border border-white/8 text-center">
                <div className="text-[10px] text-orange-400 font-mono font-bold">{row.pct}%</div>
                <div className="font-mono text-xl font-black text-white mt-0.5">
                  {Math.round((estimated1RM * row.pct) / 100)} kg
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">{row.reps}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === SUBTAB: WORKOUT LOG & WEEKLY CALENDAR === */}
      {subTab === 'log' && (
        <div className="flex flex-col gap-4">
          <div className="glass-card rounded-3xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-orange-500" /> Semana actual
              </h3>
              <span className="text-[11px] font-mono text-zinc-400">
                {currentWeekDays.filter((d) => d.trained).length}/7 días
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {currentWeekDays.map((d) => (
                <div
                  key={d.key}
                  className={`rounded-2xl py-2.5 flex flex-col items-center gap-1 border ${
                    d.trained
                      ? 'bg-orange-500/20 border-orange-500/40 text-orange-300'
                      : d.isToday
                      ? 'bg-white/10 border-white/30 text-white'
                      : 'bg-black/40 border-white/5 text-zinc-500'
                  }`}
                >
                  <span className="text-[10px] font-bold">{d.label}</span>
                  <span className="text-sm font-mono font-bold">{d.dayNum}</span>
                  <span
                    className={`w-4 h-1 rounded-full ${
                      d.trained ? 'bg-orange-500' : d.isToday ? 'bg-white' : 'bg-zinc-800'
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-zinc-400">
              Sesiones guardadas
            </h3>
            {history.length > 0 && (
              <button
                onClick={onClearHistory}
                className="text-xs text-rose-400 hover:underline cursor-pointer"
              >
                Borrar historial
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="glass-card rounded-3xl p-10 text-center flex flex-col items-center gap-2">
              <Calendar className="w-9 h-9 text-zinc-600" />
              <p className="text-sm font-bold text-zinc-200">Aún no has completado sesiones</p>
              <p className="text-xs text-zinc-500 max-w-xs">
                Completa tu primer entrenamiento guiado y quedará registrado aquí automáticamente.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {history.map((session) => {
                const d = new Date(session.dateISO);
                const dateText = d.toLocaleDateString('es-ES', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit'
                });

                return (
                  <div key={session.id} className="glass-card rounded-2xl p-4 flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-white">{session.routineName}</h4>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400 mt-0.5">
                          <span className="capitalize">{dateText}</span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {formatDuration(session.durationSec)}
                          </span>
                          <span>·</span>
                          <span className="text-orange-400 font-bold">
                            {session.completedSets}/{session.totalSets} series
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => onDeleteSession(session.id)}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {session.exercises?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-white/5">
                        {session.exercises.map((ex, idx) => (
                          <span
                            key={`${ex.exerciseId}-${idx}`}
                            className="text-[11px] px-2.5 py-0.5 rounded-full bg-black/50 text-zinc-300 border border-white/8"
                          >
                            {ex.name} · {ex.setsDone}/{ex.setsPlanned}
                            <span className="block text-zinc-400">
                              {ex.entries?.map(s => describeSet(s, ex.kind)).join(' · ') || [ex.reps, ex.weight].filter(Boolean).join(' × ')}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
