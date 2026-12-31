import React, { useCallback, useEffect, useRef, useState } from 'react';
import { App as Native } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Sheet, UI, backStack } from './ui.jsx';
import { loadExercises } from './lib/data.js';
import { useStored } from './lib/store.js';
import { PRESETS } from './lib/equipment.mjs';
import { applyToDay, finishSession, startSession, doneSets, summary } from './lib/session.mjs';
import Onboarding from './screens/Onboarding.jsx';
import Today from './screens/Today.jsx';
import Routine from './screens/Routine.jsx';
import { ExerciseDetail, ExerciseList } from './screens/Exercises.jsx';
import Workout from './screens/Workout.jsx';
import Progress from './screens/Progress.jsx';
import Food from './screens/Food.jsx';
import { SectionList, SectionPage } from './screens/Sections.jsx';
import { prescription } from './lib/generator.mjs';
import { patternOf } from './lib/progression.mjs';
import Timer from './screens/Timer.jsx';
import { restAlert } from './lib/alert.js';
import Settings from './screens/Settings.jsx';

const TABS = [['hoy', 'Hoy'], ['rutina', 'Rutina'], ['ejercicios', 'Ejercicios'], ['comida', 'Comida'], ['progreso', 'Progreso']];
const DEFAULTS = { owned: PRESETS.cuerpo.items, level: 'principiante', goal: 'musculo' };

export default function App() {
  const [exercises, setExercises] = useState(null);
  const [error, setError] = useState('');
  const [profile, setProfile] = useStored('profile', null);
  const [plan, setPlan] = useStored('plan', { days: [], next: 0 });
  const [session, setSession] = useStored('session', null);
  const [history, setHistory] = useStored('history', []);
  const [favorites, setFavorites] = useStored('favorites', []);
  const [food, setFood] = useStored('food', null);
  const [notes, setNotes] = useStored('notes', {});
  const [recap, setRecap] = useState(null);
  const [section, setSection] = useState(null);
  const [tab, setTab] = useState('hoy');
  const [screen, setScreen] = useState(null); // 'alta' | 'ajustes' | 'entreno'
  const [skipped, setSkipped] = useState(false);
  const [info, setInfo] = useState(null);
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const restEndsAt = session?.restEndsAt ?? null;
  useEffect(() => { restAlert(restEndsAt); }, [restEndsAt]);
  useEffect(() => { loadExercises().then(setExercises).catch(e => setError(e.message)); }, []);

  const notify = useCallback((message, undo) => {
    clearTimeout(timer.current);
    setToast({ message, undo });
    timer.current = setTimeout(() => setToast(null), 6000);
  }, []);
  const undoable = useCallback((message, undo) => notify(message, undo), [notify]);

  useEffect(() => {
    const back = () => {
      const top = backStack.at(-1);
      if (top) { top(); return true; }
      if (tab !== 'hoy') { setTab('hoy'); return true; }
      return false;
    };
    const key = e => { if (e.key === 'Escape') back(); };
    window.addEventListener('keydown', key);
    const native = Capacitor.isNativePlatform() ? Native.addListener('backButton', () => { if (!back()) Native.exitApp(); }) : null;
    return () => { window.removeEventListener('keydown', key); native?.then(h => h.remove()); };
  }, [tab]);

  useEffect(() => {
    const full = () => notify('No queda espacio: el último cambio no se ha guardado.');
    window.addEventListener('storage-full', full);
    return () => window.removeEventListener('storage-full', full);
  }, [notify]);

  if (error) return <main><h1>No se pudo abrir</h1><p>{error}</p></main>;
  if (!exercises) return <main className="splash"><h1>IRONHEIM</h1><p>Cargando…</p></main>;

  const user = { ...(profile ?? DEFAULTS), weight: profile?.weight || food?.profile?.weight || '' };
  const start = (day, deload = false) => {
    if (session) { setScreen('entreno'); return; }
    setSection(null);
    setSession(startSession({ day, exercises, history, deload, careful: Number(user.age) >= 65 || user.zones?.length > 0 }));
    setScreen('entreno');
  };
  const discard = () => {
    const before = session;
    setSession(null);
    setScreen(null);
    if (doneSets(before)) notify('Entreno descartado', () => setSession(before));
    else setToast(null);
  };
  const finish = keepChanges => {
    const record = finishSession(session);
    if (record.items.length) {
      setRecap({ ...summary(record, history), name: record.name });
      setHistory(h => [record, ...h]);
      setPlan(p => {
        const at = p.days.findIndex(d => d.id === session.dayId);
        if (at < 0) return p;
        return { ...p, next: (at + 1) % p.days.length, days: keepChanges ? p.days.map(d => (d.id === session.dayId ? applyToDay(d, session) : d)) : p.days };
      });
    }
    setSession(null);
    setScreen(null);
    setTab(record.items.length ? 'progreso' : 'hoy');
  };
  const completeSetup = (next, generated) => {
    setProfile(next);
    if (generated) {
      const before = plan;
      setPlan({ ...generated, next: 0 });
      if (before.days.length) notify('Rutina nueva creada', () => setPlan(before));
    }
    setScreen(null);
    setTab(generated ? 'rutina' : 'hoy');
  };
  const target = plan.days[plan.next % Math.max(1, plan.days.length)];
  const addToRoutine = key => {
    const item = { key, sets: 3, ...prescription(key, patternOf(key), user.goal, user.level) };
    const before = plan;
    setPlan(target ? { ...plan, days: plan.days.map(d => (d.id === target.id ? { ...d, items: [...d.items, item] } : d)) } : { ...plan, days: [{ id: `d${Date.now()}`, name: 'Mi rutina', items: [item] }], next: 0 });
    notify(`Añadido a «${target?.name ?? 'Mi rutina'}»`, () => setPlan(before));
    setInfo(null);
  };
  const saveDay = s => {
    const before = plan, items = s.items.map(i => ({ key: i.key, sets: i.sets.length, ...prescription(i.key, patternOf(i.key), user.goal, user.level) })).filter(i => exercises[i.key]);
    setPlan({ ...plan, days: [...plan.days, { id: `d${Date.now()}`, name: `${s.name} (copia)`, items }] });
    notify('Añadido a tu rutina', () => setPlan(before));
  };
  const setup = () => setScreen('alta');
  const onboarding = screen === 'alta' || (!profile && !skipped);

  return (
    <UI.Provider value={{ notify, undoable }}>
      {onboarding ? (
        <Onboarding exercises={exercises} initial={profile} onDone={completeSetup} onSkip={() => { setSkipped(true); setScreen(null); }} />
      ) : (
        <>
          <header className="bar top"><b className="logo">IRON<i>HEIM</i></b><button className="icon" aria-label="Ajustes" onClick={() => setScreen('ajustes')}>⚙</button></header>
          {tab === 'hoy' && <Today plan={plan} exercises={exercises} session={session} history={history} blocked={profile?.blocked} level={user.level} onTimer={() => setScreen('crono')}
            onStart={start} onResume={() => setScreen('entreno')} onSaveSession={() => finish(false)} onDiscard={discard} onSetup={setup} />}
          {tab === 'rutina' && <Routine plan={plan} setPlan={setPlan} exercises={exercises} profile={user} favorites={favorites} onInfo={setInfo} onSetup={setup} />}
          {tab === 'ejercicios' && <main><h1>Ejercicios</h1><SectionList onOpen={setSection} /><h3>Todos</h3><ExerciseList exercises={exercises} owned={user.owned} favorites={favorites} onInfo={setInfo} /></main>}
          {tab === 'comida' && <Food food={food} setFood={setFood} profile={profile} onWeight={weight => setProfile(p => (p ? { ...p, weight } : p))} />}
          {tab === 'progreso' && <Progress history={history} setHistory={setHistory} exercises={exercises} profile={user} onSaveDay={saveDay} />}
          <nav className="tabs">{TABS.map(([id, name]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{name}</button>)}</nav>
          {screen === 'ajustes' && <Settings history={history} exercises={exercises} onClose={() => setScreen(null)} onSetup={setup} />}
          {screen === 'crono' && <Timer onClose={() => setScreen(null)} />}
          {screen === 'entreno' && session && <Workout session={session} setSession={setSession} exercises={exercises} history={history} profile={user} favorites={favorites}
            notes={notes} setNotes={setNotes} onInfo={setInfo} onMinimize={() => setScreen(null)} onFinish={finish} onDiscard={discard} />}
          {section && <SectionPage key={section} id={section} exercises={exercises} owned={user.owned} busy={Boolean(session)} onInfo={setInfo} onStart={start} onClose={() => setSection(null)} />}
          {info && <ExerciseDetail exercise={exercises[info]} exercises={exercises} mass={user.weight} zones={user.zones} addLabel={`Añadir a «${target?.name ?? 'Mi rutina'}»`} onAdd={screen === 'entreno' ? null : () => addToRoutine(info)} favorite={favorites.includes(info)} onClose={() => setInfo(null)}
            onFavorite={() => setFavorites(f => (f.includes(info) ? f.filter(k => k !== info) : [...f, info]))} />}
        </>
      )}
      {recap && <Sheet title="Entreno guardado" onClose={() => setRecap(null)}>
        <p>{recap.name} · {recap.minutes} min · {recap.sets} {recap.sets === 1 ? 'serie' : 'series'}{recap.volume ? ` · ${recap.volume.toLocaleString('es-ES')} kg movidos` : ''}</p>
        {recap.rows.map((r, n) => <div className="rule" key={n}><span>{exercises[r.key]?.name}</span><b>{r.record ? 'Récord' : ''}</b><small>{r.text}</small></div>)}
        <button className="primary" onClick={() => setRecap(null)}>Listo</button>
      </Sheet>}
      {toast && <div className="toast" role="status"><span>{toast.message}</span>{toast.undo && <button onClick={() => { toast.undo(); setToast(null); }}>Deshacer</button>}</div>}
    </UI.Provider>
  );
}
