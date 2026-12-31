import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChartColumn, ClipboardList, Dumbbell, House, Settings as Cog, Utensils } from 'lucide-react';
import { App as Native } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Sheet, UI, backStack } from './ui.jsx';
import { loadExercises } from './lib/data.js';
import { patchPlace, withPlace } from './lib/places.mjs';
import { generate } from './lib/generator.mjs';
import { useStored } from './lib/store.js';
import { PRESETS } from './lib/equipment.mjs';
import { applyToDay, easeRoutine, finishSession, startSession, doneSets, summary } from './lib/session.mjs';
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
import Gear from './screens/Gear.jsx';
import Circuits from './screens/Circuits.jsx';
import Timer from './screens/Timer.jsx';
import { restAlert } from './lib/alert.js';
import Settings from './screens/Settings.jsx';

const TABS = [['hoy', 'Hoy', House], ['rutina', 'Rutina', ClipboardList], ['ejercicios', 'Ejercicios', Dumbbell], ['comida', 'Comida', Utensils], ['progreso', 'Progreso', ChartColumn]];
const DEFAULTS = { owned: PRESETS.cuerpo.items, level: 'principiante', goal: 'musculo' };

export default function App() {
  const [base, setExercises] = useState(null);
  const [custom, setCustom] = useStored('custom', []);
  const [wod, setWod] = useState(null);
  const exercises = useMemo(() => base && { ...base, ...Object.fromEntries(custom.filter(c => base[c.key.split('~')[0]]).map(c => [c.key, { ...base[c.key.split('~')[0]], ...c, custom: true }])) }, [base, custom]);
  const [error, setError] = useState('');
  const [profile, setProfile] = useStored('profile', null);
  const [plan, setPlan] = useStored('plan', { days: [], next: 0 });
  const [session, setSession] = useStored('session', null);
  const [history, setHistory] = useStored('history', []);
  const [favorites, setFavorites] = useStored('favorites', []);
  const [food, setFood] = useStored('food', null);
  const [foods, setFoods] = useStored('foods', []); // productos propios
  const [notes, setNotes] = useStored('notes', {});
  // Lo que molesta hoy: las zonas caducan al acabar el día; el aviso médico, solo cuando la persona lo quita.
  const [body, setBody] = useStored('body', []); // peso corporal: [{ at, kg }], lo último primero
  const [pain, setPain] = useStored('pain', null);
  const [ease, setEase] = useState(null);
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
    setToast(message ? { message, undo } : null);
    timer.current = setTimeout(() => setToast(null), undo ? 6000 : 3000);
  }, []);
  const undoable = useCallback((message, undo) => notify(message, undo), [notify]);

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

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

  const user = { ...withPlace(profile ?? DEFAULTS), weight: profile?.weight || food?.profile?.weight || '' };
  const sore = pain && new Date(pain.at).toDateString() === new Date().toDateString() ? pain.zones : [];
  const stop = pain?.stop ? 'Con dolor en el pecho, ahogo, mareo o desmayo no entrenes. Si te pasa ahora, llama al 112. Si ya se te ha pasado, consulta a un médico antes de volver.' : null;
  const blocked = stop ?? profile?.blocked ?? null;
  // Para avisos y sugerencias cuentan las molestias de siempre y las de hoy.
  const today = { ...user, zones: [...new Set([...(user.zones ?? []), ...sore])] };
  const start = (day, deload = false) => {
    if (blocked) { setSection(null); setScreen(null); setTab('hoy'); notify(blocked); return; }
    if (session) { setScreen('entreno'); return; }
    const next = startSession({ day, exercises, history, deload, careful: Number(user.age) >= 65 || today.zones.length > 0, gear: user.gear, owned: user.places?.length > 1 ? user.owned : null, zones: sore, have: user.owned, goal: user.goal, level: user.level, marks: user.marks });
    if (day?.items.length && !next.items.length) { notify('Con esa molestia no queda ningún ejercicio de este entreno.'); return; }
    setSection(null);
    setSession(next);
    setWod(null);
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
      setRecap({ ...summary(record, history, exercises), name: record.name, pain: record.rehab && record.items.some(i => i.effort === 'fuerte') });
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
  const logWeight = kg => {
    if (!(Number(kg) > 0) || Number(body[0]?.kg) === Number(kg)) return;
    const today = new Date().toDateString();
    setBody([{ at: Date.now(), kg: Number(kg) }, ...body.filter(b => new Date(b.at).toDateString() !== today)]);
  };
  // Apuntar el peso actualiza también la carga articular y las calorías.
  const weigh = kg => {
    logWeight(kg);
    setProfile(p => (p ? { ...p, weight: kg } : p));
    setFood(f => (f ? { ...f, profile: { ...f.profile, weight: kg } } : f));
    notify('Peso apuntado');
  };
  const completeSetup = (next, generated) => {
    setProfile(next.places?.length ? patchPlace(next, { owned: next.owned, gear: next.gear ?? null }) : next);
    logWeight(next.weight);
    if (generated) {
      const before = plan;
      setPlan({ ...generated, next: 0 });
      if (before.days.length) notify('Rutina nueva creada', () => setPlan(before));
    }
    setScreen(null);
    if (!generated && !next.blocked && (next.zones ?? []).some(z => !(profile?.zones ?? []).includes(z))) {
      const eased = easeRoutine(plan.days, exercises, next.zones, { have: next.owned, goal: next.goal, level: next.level });
      if (eased.changes.length || eased.missing.length) setEase(eased);
    }
    if (!generated && plan.days.length && !next.blocked) notify('Datos guardados');
    else setTab(generated && plan.days.length ? 'rutina' : 'hoy');
  };
  const target = plan.days[plan.next % Math.max(1, plan.days.length)];
  const addToRoutine = key => {
    const item = { key, sets: 3, ...prescription(key, patternOf(key), user.goal, user.level) };
    const before = plan;
    setPlan(target ? { ...plan, days: plan.days.map(d => (d.id === target.id ? { ...d, items: [...d.items, item] } : d)) } : { ...plan, days: [{ id: `d${Date.now()}`, name: 'Mi rutina', items: [item] }], next: 0 });
    notify(`Añadido a «${target?.name ?? 'Mi rutina'}»`, () => setPlan(before));
    setInfo(null);
  };
  // Conserva los nombres y por dónde va la rotación. Con un día, solo cambia ese.
  const shuffle = only => {
    const before = plan, variant = (plan.variant ?? 0) + 1, made = generate({ exercises: base, ...user, variant });
    const same = made.days.length === plan.days.length;
    setPlan(only ? { ...plan, variant, days: plan.days.map((d, n) => (d.id === only ? { ...d, items: made.days[n].items } : d)) }
      : { ...made, variant, next: plan.next % made.days.length, days: made.days.map((d, n) => (same ? { ...d, id: plan.days[n].id, name: plan.days[n].name } : d)) });
    notify('Otra combinación lista', () => setPlan(before));
  };
  const saveClock = record => {
    setRecap({ ...summary(record, history, exercises), name: record.name });
    setHistory(h => [record, ...h]);
    setScreen(null); setWod(null); setTab('progreso');
  };
  const copyExercise = ({ name, text }) => {
    const from = exercises[info].key.split('~')[0], key = `${from}~${Date.now()}`;
    setCustom(c => [...c, { key, name: name.trim(), aliases: '', ...(text.trim() ? { text: text.trim() } : {}) }]);
    setInfo(key);
    notify('Ejercicio creado');
  };
  const dropExercise = () => {
    const before = custom, planBefore = plan, key = info;
    setInfo(null);
    setCustom(custom.filter(c => c.key !== key));
    setPlan({ ...plan, days: plan.days.map(d => ({ ...d, items: d.items.filter(i => i.key !== key) })) });
    notify('Ejercicio borrado', () => { setCustom(before); setPlan(planBefore); });
  };
  const saveDay = s => {
    const before = plan, items = s.items.map(i => ({ key: i.key, sets: i.sets.length, ...prescription(i.key, patternOf(i.key), user.goal, user.level) })).filter(i => exercises[i.key]);
    setPlan({ ...plan, days: [...plan.days, { id: `d${Date.now()}`, name: `${s.name} (copia)`, items }] });
    notify('Añadido a tu rutina', () => setPlan(before));
  };
  const setup = () => setScreen('alta');
  const onboarding = screen === 'alta' || screen === 'rehacer' || screen === 'salud' || (!profile && !skipped);

  return (
    <UI.Provider value={{ notify, undoable }}>
      {onboarding ? (
        <Onboarding from={screen === 'salud' ? 2 : 0} exercises={exercises} initial={profile && user} hasPlan={plan.days.length > 0 && screen !== 'rehacer'} onDone={completeSetup} onSkip={() => { setSkipped(true); setScreen(null); }} />
      ) : (
        <>
          <header className="bar top"><b className="logo"><img src="./emblema.png" alt="" />IRON<i>HEIM</i></b><button className="icon" aria-label="Ajustes" onClick={() => setScreen('ajustes')}><Cog /></button></header>
          {tab === 'hoy' && <Today plan={plan} exercises={exercises} session={session} history={history} blocked={blocked} stop={Boolean(stop)} sore={sore} onPain={setPain} profile={user} level={user.level} onTimer={() => { setWod(null); setScreen('crono'); }} onCircuits={() => setScreen('circuitos')} owned={user.places?.length > 1 ? user.owned : null} places={{ list: user.places ?? [], at: user.place ?? 0 }} onPlace={place => setProfile(p => ({ ...p, place }))}
            onStart={start} onResume={() => setScreen('entreno')} onSaveSession={() => finish(false)} onDiscard={discard} onSetup={setup} onHealth={() => setScreen('salud')} />}
          {tab === 'rutina' && <Routine plan={plan} setPlan={setPlan} exercises={exercises} profile={user} favorites={favorites} onInfo={setInfo} onSetup={() => setScreen('rehacer')} onShuffle={shuffle} canOne={i => { const n = generate({ exercises: base, ...user }).days.length; return n === plan.days.length && i < n; }} />}
          {tab === 'ejercicios' && <main><h1>Ejercicios</h1><ExerciseList zones={today.zones} exercises={exercises} owned={user.owned} favorites={favorites} onInfo={setInfo}><SectionList onOpen={setSection} /><h3>Todos</h3></ExerciseList></main>}
          {tab === 'comida' && <Food food={food} setFood={setFood} foods={foods} setFoods={setFoods} profile={profile} onWeight={weight => { logWeight(weight); setProfile(p => (p ? { ...p, weight } : p)); }} />}
          {tab === 'progreso' && <Progress history={history} setHistory={setHistory} exercises={exercises} profile={user} body={body} onWeigh={weigh} onSaveDay={saveDay} />}
          <nav className="tabs">{TABS.map(([id, name, Icon]) => <button key={id} aria-current={tab === id ? 'page' : undefined} aria-label={name} onClick={() => setTab(id)}><Icon /><span>{name}</span></button>)}</nav>
          {screen === 'ajustes' && <Settings history={history} exercises={exercises} mass={user.weight} onClose={() => setScreen(null)} onSetup={setup} onGear={() => setScreen('lugares')} />}
          {screen === 'lugares' && <Gear profile={profile ?? DEFAULTS} setProfile={setProfile} onClose={() => setScreen('ajustes')} />}
          {screen === 'circuitos' && <Circuits exercises={exercises} profile={today} busy={Boolean(session)} onInfo={setInfo} onStart={start} onClock={w => { setWod(w); setScreen('crono'); }} onClose={() => setScreen(null)} />}
          {screen === 'crono' && <Timer wod={wod} exercises={exercises} onSave={saveClock} onClose={() => setScreen(wod ? 'circuitos' : null)} />}
          {screen === 'entreno' && session && <Workout session={session} setSession={setSession} exercises={exercises} history={history} profile={today} favorites={favorites}
            notes={notes} setNotes={setNotes} onInfo={setInfo} onMinimize={() => setScreen(null)} onFinish={finish} onDiscard={discard} />}
          {section && <SectionPage key={section} id={section} exercises={exercises} owned={user.owned} busy={Boolean(session)} blocked={blocked} history={history} onInfo={setInfo} onStart={start} onClose={() => setSection(null)} />}
          {info && <ExerciseDetail exercise={exercises[info]} exercises={exercises} mass={user.weight} zones={today.zones} onCopy={screen === 'entreno' ? null : copyExercise} onDelete={screen === 'entreno' ? null : dropExercise} addLabel={`Añadir a «${target?.name ?? 'Mi rutina'}»`} onAdd={screen === 'entreno' ? null : () => addToRoutine(info)} favorite={favorites.includes(info)} onClose={() => setInfo(null)}
            onFavorite={() => setFavorites(f => (f.includes(info) ? f.filter(k => k !== info) : [...f, info]))} />}
        </>
      )}
      {ease && <Sheet title="Tu rutina carga esa zona" onClose={() => setEase(null)}>
        <p>Ya hemos guardado tu molestia. Estos ejercicios de tu rutina son de los que más la cargan:</p>
        <ul>{[...new Map(ease.changes.map(c => [c.join(), c])).values()].map(([from, to]) => <li key={from + to}>{exercises[from].name} → <b>{exercises[to].name}</b></li>)}
          {[...new Set(ease.missing)].map(k => <li key={k}>{exercises[k].name}: se quita, no hay otro parecido con tu material</li>)}</ul>
        <button className="primary" onClick={() => { const before = plan; setPlan({ ...plan, days: ease.days }); setEase(null); notify('Rutina adaptada', () => setPlan(before)); }}>Cambiarlos</button>
        <button onClick={() => setEase(null)}>Dejar la rutina como está</button>
      </Sheet>}
      {recap && <Sheet title="Entreno guardado" onClose={() => setRecap(null)}>
        <p>{recap.name} · {recap.minutes} min · {recap.sets} {recap.sets === 1 ? 'serie' : 'series'}{recap.volume ? ` · ${recap.volume.toLocaleString('es-ES')} kg movidos` : ''}</p>
        {recap.rows.map((r, n) => <div className="rule" key={n}><span>{exercises[r.key]?.name}</span><b>{r.record ? 'Récord' : ''}</b><small>{r.text}</small></div>)}
        {recap.pain && <p className="warn">Has marcado que te ha dolido. Si sigue mañana, vuelve a la fase anterior y coméntaselo a tu fisio o médico.</p>}
        <button className="primary" onClick={() => setRecap(null)}>Listo</button>
      </Sheet>}
      {toast && <div className="toast" role="status"><span>{toast.message}</span>{toast.undo && <button onClick={() => { toast.undo(); setToast(null); }}>Deshacer</button>}</div>}
    </UI.Provider>
  );
}
