import React, { useState, useEffect, useMemo } from 'react';
import {
  Dumbbell,
  Search,
  Check,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Copy,
  ListChecks,
  LayoutGrid,
  X,
  Video,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Circle,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Activity,
  FolderPlus,
  Flame,
  ChevronDown,
  ChevronUp,
  Home,
  ChevronRight,
  Heart, Star
} from 'lucide-react';
import {
  MOVEKIT_EXERCISES_URL,
  MOVEKIT_ES_URL,
  DEFAULT_HOME_EQUIPMENT,
  EXTRA_EQUIPMENT,
  upgradeEquipment,
  newRoutineItem,
  EQUIPMENT_ES_FALLBACK,
  MUSCLE_ES_FALLBACK,
  DIFFICULTY_ES,
  PRESET_ROUTINE_SPECS,
  buildPresetItems,
  classifyEquipmentList
} from './data/muscles';
import VideoPlayer from './components/VideoPlayer';
import MuscleMap from './components/MuscleMap';
import GuidedWorkout from './components/GuidedWorkout';
import HistoryView from './components/HistoryView';
import SplashScreen from './components/SplashScreen';
import { setValues } from './utils/workout.mjs';
import useCountdown from './utils/useCountdown';

import { CalendarDays, Trophy } from 'lucide-react';
import { STORAGE_KEYS } from './utils/backup.mjs';
import { alternatives, localDay, records } from './utils/training.mjs';
import Planner from './components/Planner';
import Backup from './components/Backup';

const INITIAL_ROUTINES = [
  {
    id: 'routine-default',
    name: 'Mi Rutina Casera',
    items: []
  }
];

const DAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function toLocalDateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {}
  return fallback;
}

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

async function loadCatalog() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    if (navigator.onLine === false) throw new Error('Sin conexión');
    const [exData, esData] = await Promise.all([MOVEKIT_EXERCISES_URL, MOVEKIT_ES_URL].map(async url => {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error('Catálogo no disponible');
      return response.json();
    }));
    if (!exData.exercises?.length || !esData.exercises) throw new Error('Catálogo incompleto');
    return { exData, esData };
  } catch {
    const local = await fetch('./catalog.es.json').then(res => res.json());
    return { exData: local, esData: local.es, offline: true };
  } finally {
    clearTimeout(timeout);
  }
}

export default function App() {
  const [exercises, setExercises] = useState([]);
  const [muscleLabelsEs, setMuscleLabelsEs] = useState(MUSCLE_ES_FALLBACK);
  const [equipLabelsEs, setEquipLabelsEs] = useState(EQUIPMENT_ES_FALLBACK);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('Todos');
  const [selectedEquips, setSelectedEquips] = useState([]); // multi-select equipment filter (empty = all)
  const [selectedDifficulty, setSelectedDifficulty] = useState('Todos');
  const [showBodyMap, setShowBodyMap] = useState(false);
  const [offline, setOffline] = useState(false);
  const [favorites, setFavorites] = useState(() => loadJSON(STORAGE_KEYS.FAVORITES, []));
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favorites)); } catch { setStorageError(true); }
  }, [favorites]);
  useEffect(() => { window.scrollTo(0, 0); }, [activeTab]);
  const [showHomeGymModal, setShowHomeGymModal] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(48);

  const [homeEquipment, setHomeEquipment] = useState(() =>
    loadJSON(STORAGE_KEYS.HOME_EQUIP, null) ?? upgradeEquipment(loadJSON('ironhome_pro_home_equip_v3', null))
  );
  const [onlyMyEquipment, setOnlyMyEquipment] = useState(() =>
    loadJSON(STORAGE_KEYS.ONLY_HOME, true)
  );

  const [routines, setRoutines] = useState(() => {
    const saved = loadJSON(STORAGE_KEYS.ROUTINES, INITIAL_ROUTINES);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_ROUTINES;
  });
  const [activeRoutineId, setActiveRoutineId] = useState(() =>
    loadJSON(STORAGE_KEYS.ACTIVE_ROUTINE_ID, 'routine-default')
  );
  const [newRoutineName, setNewRoutineName] = useState('');
  const [showNewRoutineInput, setShowNewRoutineInput] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  const [history, setHistory] = useState(() => loadJSON(STORAGE_KEYS.HISTORY, []));

  const [plan, setPlan] = useState(() => loadJSON(STORAGE_KEYS.PLAN, {}));
  const [planDate, setPlanDate] = useState(localDay);
  const [measurements, setMeasurements] = useState(() => loadJSON(STORAGE_KEYS.MEASUREMENTS, []));
  const [awards, setAwards] = useState([]);
  const [storageError, setStorageError] = useState(false);
  const [modalExercise, setModalExercise] = useState(null);
  const [guidedModeOpen, setGuidedModeOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const dismissSplash = React.useCallback(() => setShowSplash(false), []);
  const [copiedBanner, setCopiedBanner] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const { remaining: timerSeconds, running: timerRunning, total: timerInitial, start: startTimer, toggle } = useCountdown();

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines)); } catch { setStorageError(true); }
  }, [routines]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.ACTIVE_ROUTINE_ID, JSON.stringify(activeRoutineId)); } catch { setStorageError(true); }
  }, [activeRoutineId]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.HOME_EQUIP, JSON.stringify(homeEquipment)); } catch { setStorageError(true); }
  }, [homeEquipment]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.ONLY_HOME, JSON.stringify(onlyMyEquipment)); } catch { setStorageError(true); }
  }, [onlyMyEquipment]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history)); } catch { setStorageError(true); }
  }, [history]);


  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2400);
  };

  const fetchCatalog = async () => {
    setLoading(true);
    setError('');
    try {
      const { exData, esData, offline } = await loadCatalog();
      setOffline(Boolean(offline));

      const mEs = { ...MUSCLE_ES_FALLBACK, ...(esData.muscles || {}) };
      const eEs = { ...EQUIPMENT_ES_FALLBACK, ...(esData.equipment || {}), ...EXTRA_EQUIPMENT };
      eEs['Home Multi-Gym'] = 'Máquina multiusos';
      eEs['Cable Machine'] = 'Polea / Multiusos';
      eEs['Smith Machine'] = 'Máquina Smith';
      eEs['Commercial Machine'] = 'Máquinas de gimnasio';
      eEs['Dumbbell'] = 'Mancuernas';
      eEs['Bench'] = 'Banco de pesas';
      eEs['Weight Plate'] = 'Discos';

      setMuscleLabelsEs(mEs);
      setEquipLabelsEs(eEs);

      const rawList = Array.isArray(exData) ? exData : exData.exercises || [];
      const esExercises = esData.exercises || {};

      const normalized = rawList.map((raw) => {
        const esEntry = esExercises[raw.slug] || {};
        const primary = Array.isArray(raw.primaryMuscles) ? raw.primaryMuscles : [];
        const secondary = Array.isArray(raw.secondaryMuscles) ? raw.secondaryMuscles : [];
        const equip = classifyEquipmentList(raw.equipment, raw.slug);

        return {
          id: String(raw.id || raw.slug),
          slug: raw.slug,
          name: esEntry.name || raw.name,
          englishName: raw.name,
          aliases: esEntry.aliases || raw.aliases || [],
          description: esEntry.description || '',
          primaryMuscles: primary,
          primaryMusclesEs: primary.map((m) => mEs[m] || m),
          mainMuscle: primary[0] || 'Core',
          mainMuscleEs: mEs[primary[0]] || primary[0] || 'General',
          secondaryMuscles: secondary,
          secondaryMusclesEs: secondary.map((m) => mEs[m] || m),
          equipment: equip,
          equipmentEs: equip.map((eq) => eEs[eq] || eq),
          difficulty: raw.difficulty || 'intermediate',
          difficultyEs: DIFFICULTY_ES[raw.difficulty] || 'Intermedio',
          met: raw.met || null,
          mechanic: raw.mechanic || '',
          isUnilateral: Boolean(raw.isUnilateral),
          posterUrl: raw.poster || '',
          videoUrl: raw.preview || ''
        };
      });

      setExercises(normalized);
    } catch (err) {
      setError(`No se pudo cargar el catálogo de ejercicios (${err.message}).`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  useEffect(() => {
    setVisibleLimit(48);
  }, [onlyFavorites, searchQuery, selectedMuscle, selectedEquips, selectedDifficulty, onlyMyEquipment, homeEquipment]);

  const exercisesById = useMemo(() => {
    const map = new Map();
    exercises.forEach((ex) => map.set(ex.id, ex));
    return map;
  }, [exercises]);

  const activeRoutine = useMemo(() => {
    return routines.find((r) => r.id === activeRoutineId) || routines[0];
  }, [routines, activeRoutineId]);

  const routineItems = activeRoutine?.items || [];

  const suggested = useMemo(() => buildPresetItems(PRESET_ROUTINE_SPECS[0], exercises, homeEquipment), [exercises, homeEquipment]);
  const homeFilteredPool = useMemo(() => {
    if (!onlyMyEquipment) return exercises;
    return exercises.filter((ex) => ex.equipment.every((eq) => homeEquipment.includes(eq)));
  }, [exercises, onlyMyEquipment, homeEquipment]);

  const muscleCounts = useMemo(() => {
    const counts = {};
    homeFilteredPool.forEach((ex) => {
      ex.primaryMuscles.forEach((m) => {
        counts[m] = (counts[m] || 0) + 1;
      });
    });
    return counts;
  }, [homeFilteredPool]);

  const muscleOptions = useMemo(() => {
    const keys = Object.keys(muscleCounts).sort((a, b) => (muscleCounts[b] || 0) - (muscleCounts[a] || 0));
    return ['Todos', ...keys];
  }, [muscleCounts]);

  const allEquipmentKeys = useMemo(() => {
    const set = new Set(DEFAULT_HOME_EQUIPMENT);
    exercises.forEach((ex) => ex.equipment.forEach((eq) => set.add(eq)));
    return Array.from(set).sort((a, b) => {
      const aDef = DEFAULT_HOME_EQUIPMENT.includes(a) ? 0 : 1;
      const bDef = DEFAULT_HOME_EQUIPMENT.includes(b) ? 0 : 1;
      if (aDef !== bDef) return aDef - bDef;
      return (equipLabelsEs[a] || a).localeCompare(equipLabelsEs[b] || b);
    });
  }, [exercises, equipLabelsEs]);

  useEffect(() => {
    if (onlyMyEquipment) setSelectedEquips(current => current.filter(eq => homeEquipment.includes(eq)));
  }, [onlyMyEquipment, homeEquipment]);

  const visibleEquipmentChips = useMemo(() => {
    const base = onlyMyEquipment ? homeEquipment : allEquipmentKeys;
    return base;
  }, [onlyMyEquipment, homeEquipment, allEquipmentKeys]);

  const equipCounts = useMemo(() => {
    const counts = {};
    homeFilteredPool.forEach((ex) => {
      if (selectedMuscle !== 'Todos' && !ex.primaryMuscles.includes(selectedMuscle)) return;
      ex.equipment.forEach((eq) => {
        counts[eq] = (counts[eq] || 0) + 1;
      });
    });
    return counts;
  }, [homeFilteredPool, selectedMuscle]);

  const toggleEquipFilter = (eq) => {
    setSelectedEquips((prev) =>
      prev.includes(eq) ? prev.filter((item) => item !== eq) : [...prev, eq]
    );
  };

  const filteredExercises = useMemo(() => {
    const q = normalize(searchQuery.trim());
    return homeFilteredPool.filter((ex) => {
      if (onlyFavorites && !favorites.includes(ex.id)) return false;
      if (selectedMuscle !== 'Todos' && !ex.primaryMuscles.includes(selectedMuscle)) return false;
      if (selectedEquips.length > 0 && !selectedEquips.every((eq) => ex.equipment.includes(eq))) return false;
      if (selectedDifficulty !== 'Todos' && ex.difficulty !== selectedDifficulty) return false;
      if (q) {
        const haystack = normalize([
          ex.name,
          ex.englishName,
          ...ex.aliases,
          ...ex.primaryMusclesEs,
          ...ex.equipmentEs,
          ...ex.equipment,
          ex.equipment.includes("Air Bike") ? "bike air bicicleta de aire" : "",
          ex.equipment.includes("Kettlebell") ? "catebell" : ""
        ]
          .join(' '));
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [homeFilteredPool, selectedMuscle, selectedEquips, selectedDifficulty, searchQuery, favorites, onlyFavorites]);

  const weekStrip = useMemo(() => {
    const trainedSet = new Set(history.map((h) => toLocalDateKey(h.dateISO)));
    const now = new Date();
    const dayOfWeek = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayOfWeek);
    return DAY_SHORT.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const key = toLocalDateKey(d);
      return {
        label,
        dayNum: d.getDate(),
        key,
        isToday: key === toLocalDateKey(now),
        trained: trainedSet.has(key)
      };
    });
  }, [history]);

  const updateActiveRoutineItems = (updater) => {
    setRoutines((prev) =>
      prev.map(r => {
        if (r.id !== activeRoutine.id) return r;
        const items = updater(r.items);
        return { ...r, items, elapsedSec: items.length ? r.elapsedSec : 0 };
      })
    );
  };

  const isInRoutine = (id) => routineItems.some((r) => r.exerciseId === id);

  const toggleExerciseInRoutine = (ex) => {
    const exists = isInRoutine(ex.id);
    updateActiveRoutineItems((items) => {
      if (exists) return items.filter((r) => r.exerciseId !== ex.id);
      return [...items, newRoutineItem(ex)];
    });
    showToast(exists ? `Quitado: ${ex.name}` : `Añadido a «${activeRoutine.name}»`);
  };

  const updateRoutineItem = (exerciseId, field, value) => {
    updateActiveRoutineItems((items) =>
      items.map((item) => {
        if (item.exerciseId !== exerciseId) return item;
        if (field === 'sets') {
          const numSets = Math.max(1, Math.min(10, Math.trunc(Number(value)) || 1));
          const nextCompleted = Array.from({ length: numSets }, (_, i) => item.completedSets?.[i] || false);
          return { ...item, sets: numSets, entries: item.entries?.slice(0, numSets), completedSets: nextCompleted };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const toggleCompletedSet = (exerciseId, setIndex) => {
    updateActiveRoutineItems((items) =>
      items.map((item) => {
        if (item.exerciseId !== exerciseId) return item;
        const nextCompleted = [...(item.completedSets || [])];
        nextCompleted[setIndex] = !nextCompleted[setIndex];
        const entries = [...(item.entries || [])];
        if (nextCompleted[setIndex]) entries[setIndex] = setValues(item, setIndex);
        return { ...item, entries, completedSets: nextCompleted };
      })
    );
  };

  const moveRoutineItem = (index, direction) => {
    updateActiveRoutineItems((items) => {
      const target = index + direction;
      if (target < 0 || target >= items.length) return items;
      const copy = [...items];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const removeRoutineItem = (exerciseId) => {
    updateActiveRoutineItems((items) => items.filter((r) => r.exerciseId !== exerciseId));
  };

  const createNewRoutine = () => {
    const name = newRoutineName.trim() || `Rutina ${routines.length + 1}`;
    const newId = `routine-${Date.now()}`;
    setRoutines((prev) => [...prev, { id: newId, name, items: [] }]);
    setActiveRoutineId(newId);
    setNewRoutineName('');
    setShowNewRoutineInput(false);
    showToast(`Rutina «${name}» creada`);
  };

  const persist = (key, next, update) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      update(next);
      return true;
    } catch {
      alert('No hay espacio disponible. Exporta una copia antes de eliminar registros.');
      return false;
    }
  };

  const openRoutine = id => {
    setActiveRoutineId(id);
    setActiveTab('routine');
  };

  const assign = (date, id) => {
    const next = { ...plan };
    if (id) next[date] = id;
    else delete next[date];
    return persist(STORAGE_KEYS.PLAN, next, setPlan);
  };

  const schedule = (date, goal, minutes, items) => {
    if (plan[date] && !confirm('¿Cambiar la rutina de ese día? La anterior seguirá en tus rutinas.')) return;
    const id = 'routine-' + Date.now();
    const name = goal + ' · ' + minutes + ' min · ' + date.slice(5).split('-').reverse().join('/');
    const circuit = ['HIIT','Híbrido','Circuito funcional'].includes(goal);
    if (!persist(STORAGE_KEYS.ROUTINES, [...routines, { id, name, items, circuit }], setRoutines)) return;
    assign(date, id);
    openRoutine(id);
  };

  const replaceExercise = (index, id) => {
    if (!id) return;
    const current = routineItems[index];
    if (current.completedSets.some(Boolean) && !confirm('¿Cambiar el ejercicio y borrar sus series en curso?')) return;
    const replacement = newRoutineItem(exercisesById.get(id));
    updateActiveRoutineItems(items => items.map((item, i) => i !== index ? item : {
      ...replacement, sets: item.sets, reps: item.reps, restSec: item.restSec,
      completedSets: Array(item.sets).fill(false)
    }));
    showToast('Ejercicio sustituido');
  };

  const deleteRoutine = (id) => {
    if (!confirm('¿Eliminar esta rutina y sus fechas del calendario? El historial se conservará.')) return;
    const remaining = Object.fromEntries(Object.entries(plan).filter(([,routineId]) => routineId !== id));
    if (!persist(STORAGE_KEYS.PLAN, remaining, setPlan)) return;
    if (routines.length <= 1) {
      updateActiveRoutineItems(() => []);
      return;
    }
    const next = routines.filter((r) => r.id !== id);
    setRoutines(next);
    if (activeRoutineId === id) setActiveRoutineId(next[0].id);
  };

  const loadPresetRoutine = (spec, goToRoutine = false) => {
    const items = buildPresetItems(spec, exercises, homeEquipment);
    if (items.length === 0) {
      showToast('Activa más equipo para cargar esta rutina');
      return;
    }
    const existing = routines.find((r) => r.name === spec.name);
    if (existing) {
      if (!window.confirm('¿Sustituir la rutina «' + existing.name + '» y sus series por la plantilla original?')) return;
      setRoutines((prev) => prev.map((r) => (r.id === existing.id ? { ...r, items, elapsedSec: 0 } : r)));
      setActiveRoutineId(existing.id);
    } else {
      const newId = `routine-${Date.now()}`;
      setRoutines((prev) => [...prev, { id: newId, name: spec.name, items }]);
      setActiveRoutineId(newId);
    }
    showToast(`Rutina «${spec.name}» lista (${items.length} ejercicios)`);
    if (goToRoutine) setActiveTab('routine');
  };

  const toggleHomeEquipmentItem = (eqKey) => {
    setHomeEquipment((prev) => {
      if (prev.includes(eqKey)) {
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== eqKey);
      }
      return [...prev, eqKey];
    });
  };

  const copyRoutineSummary = async () => {
    const lines = [`🔥 ${activeRoutine.name.toUpperCase()} - IRONHOME PRO`, ''];
    routineItems.forEach((item, i) => {
      const ex = exercisesById.get(item.exerciseId);
      if (!ex) return;
      lines.push(`${i + 1}. ${ex.name} (${ex.mainMuscleEs})`);
      if (item.kind === 'cardio') {
        lines.push([item.sets + ' series', item.reps, item.weight].filter(Boolean).join(' · '));
        return;
      }
      lines.push(`   ${item.sets} series × ${item.reps} reps | Peso: ${item.weight} | Descanso: ${item.restSec ?? 90}s`);
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch {
      showToast('No se pudo copiar. Comprueba el permiso del portapapeles.');
      return;
    }
    setCopiedBanner(true);
    setTimeout(() => setCopiedBanner(false), 2000);
  };

  const saveElapsed = (elapsedSec) => {
    setRoutines(prev => prev.map(r => r.id === activeRoutine.id ? { ...r, elapsedSec } : r));
  };

  const handleFinishGuidedWorkout = (sessionSummary) => {
    const next = [sessionSummary, ...history];
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(next));
    } catch {
      window.alert('No se pudo guardar la sesión. Comprueba el espacio disponible y vuelve a intentarlo.');
      return;
    }
    const achieved = records(sessionSummary, history);
    setAwards(achieved);
    setHistory(next);
    saveElapsed(0);
    updateActiveRoutineItems((items) =>
      items.map((it) => ({ ...it, entries: [], completedSets: Array(it.sets).fill(false) }))
    );
    setGuidedModeOpen(false);
    setActiveTab('body');
    if (!achieved.length) showToast('¡Entrenamiento guardado!');
  };

  const todayRoutine = routines.find(r => r.id === plan[localDay()] && r.items.length);
  const routineTargetedMuscles = useMemo(() => {
    const primary = new Set();
    const secondary = new Set();
    routineItems.forEach((it) => {
      const ex = exercisesById.get(it.exerciseId);
      if (!ex) return;
      ex.primaryMuscles.forEach((m) => primary.add(m));
      ex.secondaryMuscles.forEach((m) => {
        if (!primary.has(m)) secondary.add(m);
      });
    });
    return { primary: Array.from(primary), secondary: Array.from(secondary) };
  }, [routineItems, exercisesById]);


  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 font-sans pb-28">
      {/* EPIC SPLASH SCREEN */}
      {showSplash && <SplashScreen onDone={dismissSplash} />}

      {/* HEADER */}
      <header className="pt-[env(safe-area-inset-top)] sticky top-0 z-30 bg-[#050507]/85 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <img
              src="./assets/app-icon.jpg"
              alt="IronHome"
              className="w-10 h-10 rounded-xl object-cover border border-orange-500/40 shadow-lg shadow-orange-500/20 group-hover:scale-105 transition"
            />
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-wider text-white leading-none flex items-center gap-1 uppercase">
                IRON<span className="text-orange-500">HOME</span>
              </h1>
              <span className="text-[10px] font-mono text-zinc-500 tracking-wide">
                {loading ? 'Sincronizando 3D...' : `${homeFilteredPool.length} ejercicios · Mi Gym`}
              </span>
            </div>
          </div>

          {/* Desktop Navigation Pill */}
          <div className="hidden lg:flex items-center gap-1 bg-zinc-950/90 p-1 rounded-full border border-white/[0.08] shadow-inner">
            {[
              { id: 'home', label: 'Inicio', icon: Home },
              { id: 'catalog', label: 'Catálogo', icon: LayoutGrid },
              { id: 'routine', label: 'Mi Rutina', icon: ListChecks, badge: routineItems.length },
              { id: 'plan', label: 'Plan', icon: CalendarDays },
              { id: 'body', label: 'Cuerpo', icon: Activity, badge: history.length }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-black shadow-md shadow-orange-500/25'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {tab.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                        active ? 'bg-black/25 text-black' : 'bg-orange-500/20 text-orange-400'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Home Gym Config Button */}
          <button
            onClick={() => setShowHomeGymModal(true)}
            className="px-3 py-2 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-zinc-200 flex items-center gap-1.5 cursor-pointer transition active:scale-95"
            title="Configurar mi equipo en casa"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-orange-400" />
            <span className="hidden md:inline">Mi Equipo</span>
            <span className="px-1.5 py-0.2 rounded-full bg-orange-500/20 text-orange-400 text-[10px] font-mono font-black">
              {homeEquipment.length}
            </span>
          </button>
        </div>
      </header>

      {storageError && <p role="alert" className="p-3 text-center text-sm text-rose-200 bg-rose-950">
        No se han guardado todos los cambios. Exporta una copia desde Cuerpo → Progreso antes de salir.
      </p>}
      {/* TOAST */}
      {toastMsg && (
        <div role="status" className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-orange-500 text-black text-xs font-black shadow-2xl shadow-orange-500/40 border border-white/20">
          {toastMsg}
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
        {/* LOADING / ERROR */}
        {offline && <div role="status" className="flex items-center justify-between gap-2 mb-4 px-4 py-3 rounded-2xl bg-orange-400/10 text-orange-200 text-xs">
          Catálogo local · Sin vídeos <button className="font-bold underline" onClick={fetchCatalog}>Reconectar</button>
        </div>}
        {loading && (
          <div className="glass-card rounded-3xl p-14 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-9 h-9 text-orange-500 animate-spin" />
            <p className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              Preparando tu gimnasio casero...
            </p>
            <p className="text-xs text-zinc-400">Cargando ejercicios en español y animaciones 3D.</p>
          </div>
        )}

        {!loading && error && (
          <div className="glass-card border-rose-500/30 rounded-3xl p-10 flex flex-col items-center justify-center gap-3 text-center">
            <AlertCircle className="w-9 h-9 text-rose-500" />
            <p className="text-sm font-semibold text-white">{error}</p>
            <button
              onClick={fetchCatalog}
              className="mt-1 px-5 py-2.5 rounded-full bg-orange-500 hover:bg-orange-400 text-black text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reintentar
            </button>
          </div>
        )}

        {!loading && !error && activeTab === 'plan' && (
          <Planner exercises={exercises} equipment={homeEquipment} history={history} routines={routines}
            plan={plan} onPlan={assign} onOpen={openRoutine} onCreate={schedule} initialDate={planDate}/>
        )}

        {/* ==================== INICIO (FLAGSHIP DASHBOARD) ==================== */}
        {!loading && !error && activeTab === 'home' && (
          <div className="flex flex-col gap-6 max-w-4xl mx-auto">
            {/* Greeting + Minimal 7-Day Activity Strip */}
            <div className="flex flex-col gap-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-orange-400">
                    {new Date().toLocaleDateString('es-ES', {weekday:'long', day:'numeric', month:'long'})}
                  </span>
                  <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white leading-none mt-1">
                    Tu semana
                  </h2>
                </div>
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900/90 border border-white/10">
                  <Flame className="w-4 h-4 text-orange-500" />
                  <span className="text-xs font-mono font-bold text-white">{weekStrip.filter(day => day.trained).length}/7 días</span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2.5">
                {weekStrip.map((d) => (
                  <button key={d.key} aria-label={'Plan del ' + d.key} onClick={() => {setPlanDate(d.key); setActiveTab('plan');}} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`w-full h-1.5 rounded-full transition-all ${
                        d.trained
                          ? 'bg-gradient-to-r from-orange-500 to-rose-500 shadow-sm shadow-orange-500/50'
                          : plan[d.key] ? 'bg-orange-400' : d.isToday
                          ? 'bg-white'
                          : 'bg-zinc-800/90'
                      }`}
                    />
                    <span
                      className={`text-[10px] font-bold tracking-wider ${
                        d.isToday ? 'text-white' : d.trained ? 'text-orange-400' : 'text-zinc-500'
                      }`}
                    >
                      {d.isToday ? 'HOY' : `${d.label} ${d.dayNum}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={() => {setPlanDate(localDay()); setActiveTab('plan');}}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-orange-500/15 border border-orange-500/40 text-orange-300 font-bold text-sm p-3">
                <Sparkles size={18}/> Generar entrenamiento
              </button>
              {todayRoutine && <button className="flex-1 rounded-2xl glass-card text-sm font-bold p-3" onClick={() => openRoutine(todayRoutine.id)}>
                Hoy · {todayRoutine.name}
              </button>}
            </div>
            {/* CINEMATIC HERO CARD */}
            <div className="relative overflow-hidden rounded-[28px] border border-orange-500/35 bg-[#09090c] p-6 sm:p-8 shadow-2xl shadow-black/90 min-h-[265px] flex items-center">
              <img
                src="./assets/hero-cover.jpg"
                alt="Entreno de Hoy"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-60 pointer-events-none scale-[1.01]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#050507] via-[#050507]/85 to-[#050507]/30 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050507]/90 via-transparent to-transparent pointer-events-none" />

              <div className="relative z-10 w-full flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex flex-col gap-3 flex-1">
                  <span className="inline-flex items-center gap-1.5 self-start text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/35 backdrop-blur-md">
                    <Star className="w-3 h-3 fill-orange-400 text-orange-400" /> INICIO RÁPIDO
                  </span>

                  <div>
                    <div className="text-[11px] uppercase tracking-widest text-zinc-400 font-bold">
                      {routineItems.length > 0 ? 'TU RUTINA ACTIVA' : 'RECOMENDADO PARA TU EQUIPO'}
                    </div>
                    <h3 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight uppercase leading-[0.95] mt-1">
                      {routineItems.length > 0 ? activeRoutine.name : 'FULL BODY CASERO'}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md text-zinc-100 border border-white/10">
                        {routineItems.length > 0 ? `${routineItems.length} ejercicios` : `${suggested.length} ejercicios`}
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md text-zinc-100 border border-white/10">
                        {routineItems.length > 0
                          ? `${routineItems.reduce((a, b) => a + (b.sets || 0), 0)} series`
                          : `${suggested.reduce((sum, item) => sum + item.sets, 0)} series`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    {routineItems.length > 0 ? (
                      <>
                        <button
                          onClick={() => setGuidedModeOpen(true)}
                          className="px-7 py-3.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 ember-glow hover:brightness-110 active:scale-[0.98] text-black text-xs font-black tracking-widest uppercase flex items-center gap-2 cursor-pointer transition"
                        >
                          <Play className="w-4 h-4 fill-black" /> {routineItems.some(it => it.completedSets.some(Boolean)) ? 'CONTINUAR' : 'EMPEZAR AHORA'}
                        </button>
                        <button
                          onClick={() => setActiveTab('routine')}
                          className="px-5 py-3.5 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 text-white text-xs font-bold cursor-pointer transition"
                        >
                          Editar rutina
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => loadPresetRoutine(PRESET_ROUTINE_SPECS[0], true)}
                        className="px-7 py-3.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 ember-glow hover:brightness-110 active:scale-[0.98] text-black text-xs font-black tracking-widest uppercase flex items-center gap-2 cursor-pointer transition"
                      >
                        <Play className="w-4 h-4 fill-black" /> CARGAR FULL BODY
                      </button>
                    )}
                  </div>
                </div>

                {/* Illuminated Anatomical Muscle Stage */}
                <div className="hidden md:block self-center md:self-auto bg-black/55 backdrop-blur-md border border-white/10 rounded-3xl px-4 py-3 shrink-0">
                  <MuscleMap
                    primaryMuscles={
                      routineItems.length > 0
                        ? routineTargetedMuscles.primary
                        : ['Chest', 'Back', 'Quadriceps', 'Shoulders']
                    }
                    secondaryMuscles={
                      routineItems.length > 0
                        ? routineTargetedMuscles.secondary
                        : ['Triceps', 'Biceps', 'Core']
                    }
                    scale={0.56}
                    compact
                  />
                </div>
              </div>
            </div>

            {/* 2 Clean Quick Action Glass Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                onClick={() => setActiveTab('catalog')}
                className="glass-card hover:border-orange-500/45 rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer transition active:scale-[0.99] text-left group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500/25 to-rose-500/15 border border-orange-500/35 text-orange-400 flex items-center justify-center shrink-0">
                    <LayoutGrid className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white group-hover:text-orange-400 transition">
                      Entreno Personalizado
                    </div>
                    <div className="text-xs text-zinc-400">
                      Elige músculos en el mapa y marca ejercicios
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:text-orange-400 transition shrink-0" />
              </button>

              <button
                onClick={() => setShowHomeGymModal(true)}
                className="glass-card hover:border-orange-500/45 rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer transition active:scale-[0.99] text-left group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-zinc-900 border border-white/10 text-orange-400 flex items-center justify-center shrink-0">
                    <Dumbbell className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white group-hover:text-orange-400 transition">
                      Mi Gimnasio en Casa
                    </div>
                    <div className="text-xs text-zinc-400">
                      {homeEquipment.length} aparatos activos · {homeFilteredPool.length} ejercicios
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-zinc-500 group-hover:text-orange-400 transition shrink-0" />
              </button>
            </div>

            {/* Editorial Program Posters */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="font-display text-xl font-extrabold uppercase tracking-wider text-zinc-200">
                  PROGRAMAS CASEROS
                </h3>
                <button
                  onClick={() => setActiveTab('routine')}
                  className="text-xs font-bold text-orange-400 hover:underline cursor-pointer"
                >
                  Ver mis rutinas →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {PRESET_ROUTINE_SPECS.map((spec) => (
                  <button
                    key={spec.id}
                    onClick={() => loadPresetRoutine(spec, true)}
                    className="relative overflow-hidden group text-left p-5 rounded-3xl bg-[#101014] border border-white/10 hover:border-orange-500/50 transition cursor-pointer flex flex-col justify-between gap-3 min-h-[142px] active:scale-[0.99]"
                  >
                    {spec.banner && (
                      <>
                        <img
                          src={spec.banner}
                          alt={spec.name}
                          className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-105 group-hover:opacity-65 transition duration-500 pointer-events-none"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#050507] via-[#050507]/85 to-transparent pointer-events-none" />
                      </>
                    )}
                    <div className="relative z-10 flex items-start justify-between gap-2">
                      <span className="font-display text-2xl font-extrabold text-white group-hover:text-orange-400 transition uppercase leading-none tracking-wide drop-shadow">
                        {spec.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-black/65 text-orange-300 border border-orange-500/35 shrink-0 backdrop-blur-md">
                        {spec.tag}
                      </span>
                    </div>
                    <div className="relative z-10 flex items-end justify-between gap-3">
                      <p className="text-xs text-zinc-300 leading-relaxed max-w-[82%]">{spec.description}</p>
                      <span className="w-8 h-8 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-black flex items-center justify-center shrink-0 group-hover:scale-110 transition shadow-md shadow-orange-500/30">
                        <ChevronRight className="w-4 h-4 stroke-[3]" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== CATÁLOGO ==================== */}
        {!loading && !error && activeTab === 'catalog' && (
          <div className="flex flex-col gap-5">
            {/* Compact Top Search & Controls */}
            <div className="glass-card rounded-3xl p-3.5 flex flex-col gap-3">
              <div className="flex flex-col lg:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Buscar ejercicio" placeholder="Ejercicio, músculo o aparato"
                    className="w-full pl-10 pr-8 py-2.5 rounded-full bg-black/60 border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setOnlyMyEquipment((v) => !v)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition border ${
                      onlyMyEquipment
                        ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                        : 'bg-black/50 text-zinc-300 border-white/10'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {onlyMyEquipment ? 'Mi equipo' : `Todos (${exercises.length})`}
                  </button>

                  <select
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                    className="px-3.5 py-2 rounded-full bg-black/60 border border-white/10 text-xs font-semibold text-zinc-200 focus:outline-none focus:border-orange-500 cursor-pointer"
                  >
                    <option value="Todos">Nivel: Todos</option>
                    <option value="beginner">Principiante</option>
                    <option value="intermediate">Intermedio</option>
                    <option value="advanced">Avanzado</option>
                  </select>

                  <button
                    onClick={() => setShowBodyMap((v) => !v)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition border ${
                      showBodyMap
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : 'bg-black/50 text-zinc-400 border-white/10'
                    }`}
                  >
                    {showBodyMap ? 'Ocultar mapa' : 'Mapa muscular'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={onlyFavorites}
                    onClick={() => setOnlyFavorites(v => !v)}
                    className="flex gap-2 items-center rounded-full px-4 py-2 text-xs font-bold border border-white/15 text-zinc-300 aria-pressed:border-rose-400/50 aria-pressed:bg-rose-500/15 aria-pressed:text-rose-300"
                  >
                    <Heart size={16} fill={onlyFavorites ? 'currentColor' : 'none'} /> Favoritos · {favorites.length}
                  </button>
                </div>
              </div>
              {/* Equipment multi-select pills with counts (combine e.g. Máquina multiusos + Banco de pesas) */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                <button
                  onClick={() => setSelectedEquips([])}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition cursor-pointer border ${
                    selectedEquips.length === 0
                      ? 'bg-white text-black border-white font-bold'
                      : 'bg-black/40 text-zinc-400 border-white/8 hover:text-white'
                  }`}
                >
                  Todos los aparatos
                </button>
                {visibleEquipmentChips.map((eq) => {
                  const active = selectedEquips.includes(eq);
                  const count = equipCounts[eq] || 0;
                  return (
                    <button
                      key={eq}
                      onClick={() => toggleEquipFilter(eq)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition cursor-pointer border flex items-center gap-1.5 ${
                        active
                          ? 'bg-white text-black border-white font-bold'
                          : 'bg-black/40 text-zinc-400 border-white/8 hover:text-white'
                      }`}
                    >
                      <span>{equipLabelsEs[eq] || eq}</span>
                      <span
                        className={`text-[10px] font-mono ${
                          active ? 'text-black/70' : 'text-zinc-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive SVG Muscle Map + Muscle Chips */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {showBodyMap && (
                <div className="lg:col-span-5 glass-card rounded-3xl p-4 flex flex-col items-center justify-center">
                  <div className="w-full flex items-center justify-between mb-1 px-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
                      Anatomía interactiva
                    </span>
                    {selectedMuscle !== 'Todos' && (
                      <button
                        onClick={() => setSelectedMuscle('Todos')}
                        className="text-[11px] font-bold text-orange-400 hover:underline cursor-pointer"
                      >
                        Ver todos
                      </button>
                    )}
                  </div>
                  <MuscleMap
                    selectedMuscle={selectedMuscle}
                    onSelectMuscle={(m) => setSelectedMuscle(m)}
                    scale={0.78}
                  />
                </div>
              )}

              <div className={`${showBodyMap ? 'lg:col-span-7' : 'lg:col-span-12'} glass-card rounded-3xl p-4 flex flex-col justify-between gap-3`}>
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
                      Filtrar por músculo
                    </span>
                    <span className="text-xs text-zinc-400">
                      <strong className="text-white font-mono">{filteredExercises.length}</strong> {filteredExercises.length === 1 ? "resultado" : "resultados"}
                    </span>
                  </div>
                  <div className="flex overflow-x-auto sm:flex-wrap gap-1.5 no-scrollbar [&>button]:shrink-0">
                    {muscleOptions.map((grp) => {
                      const label = grp === 'Todos' ? 'Todos' : muscleLabelsEs[grp] || grp;
                      const count = grp === 'Todos' ? homeFilteredPool.length : muscleCounts[grp] || 0;
                      const active = selectedMuscle === grp;
                      return (
                        <button
                          key={grp}
                          onClick={() => setSelectedMuscle(grp)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer border flex items-center gap-1.5 ${
                            active
                              ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-black border-transparent shadow-md shadow-orange-500/20'
                              : 'bg-black/45 text-zinc-300 border-white/8 hover:border-white/20'
                          }`}
                        >
                          <span>{label}</span>
                          <span
                            className={`text-[10px] font-mono px-1.5 rounded-full ${
                              active ? 'bg-black/25 text-black' : 'bg-white/6 text-zinc-400'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(selectedMuscle !== 'Todos' || selectedEquips.length > 0 || selectedDifficulty !== 'Todos' || searchQuery || onlyFavorites) && (
                  <div className="pt-2 border-t border-white/6 flex justify-end">
                    <button
                      onClick={() => {
                        setSelectedMuscle('Todos');
                        setSelectedEquips([]);
                        setSelectedDifficulty('Todos');
                        setOnlyFavorites(false);
                        setSearchQuery('');
                      }}
                      className="text-xs font-bold text-orange-400 hover:underline cursor-pointer"
                    >
                      Limpiar filtros
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Exercise Cards Grid */}
            {filteredExercises.length === 0 ? (
              <div className="glass-card rounded-3xl p-12 text-center flex flex-col items-center gap-2">
                <Search className="w-8 h-8 text-zinc-600" />
                <p className="text-sm font-bold text-zinc-200">No hay ejercicios con estos filtros</p>
                <p className="text-xs text-zinc-500">{onlyFavorites && !favorites.length ? 'Pulsa el corazón de un ejercicio para guardarlo aquí.' : 'Prueba a quitar algún filtro o cambiar a «Todos».'}</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredExercises.slice(0, visibleLimit).map((ex) => {
                    const added = isInRoutine(ex.id);
                    return (
                      <div
                        key={ex.id}
                        onClick={() => setModalExercise(ex)}
                        className={`group glass-card rounded-3xl overflow-hidden flex flex-col justify-between cursor-pointer transition-all hover:-translate-y-1 ${
                          added
                            ? 'ring-2 ring-orange-500/90 shadow-xl shadow-orange-500/15'
                            : 'hover:border-orange-500/40'
                        }`}
                      >
                        {/* Thumbnail with floating quick-add circular button */}
                        <div className={ex.posterUrl ? "relative aspect-[16/10] bg-black overflow-hidden flex items-center justify-center" : "relative h-14 overflow-hidden"}>
                          {ex.posterUrl ? (
                            <img
                              src={ex.posterUrl}
                              alt={ex.name}
                              loading="lazy"
                              className="w-full h-full object-contain bg-black group-hover:scale-105 transition duration-500"
                            />
                          ) : null}
                          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0e0e12] to-transparent pointer-events-none" />

                          <span className="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md text-rose-300 border border-rose-500/30">
                            {ex.mainMuscleEs}
                          </span>

                          {/* Instant one-tap circular check/add button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExerciseInRoutine(ex);
                            }}
                            title={added ? 'Quitar de mi rutina' : 'Añadir a mi rutina'}
                            className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition active:scale-90 border ${
                              added
                                ? 'bg-orange-500 text-black border-orange-300 shadow-lg shadow-orange-500/40'
                                : 'bg-black/70 backdrop-blur-md text-white border-white/20 hover:bg-orange-500 hover:text-black hover:border-orange-400'
                            }`}
                          >
                            {added ? <Check className="w-4 h-4 stroke-[3]" /> : <Plus className="w-4 h-4 stroke-[2.5]" />}
                          </button>

                          <span className={`absolute ${ex.posterUrl ? "bottom-2 right-2.5" : "top-3 right-16"} text-[10px] font-medium px-2 py-0.5 rounded-full bg-black/70 text-zinc-300 border border-white/10`}>
                            {ex.difficultyEs}
                          </span>
                        </div>

                        <div className="px-4 pb-4 pt-2 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <button className="text-left font-bold text-sm text-white leading-snug hover:text-orange-400">{ex.name}</button>
                            <button aria-label={'Favorito: ' + ex.name} aria-pressed={favorites.includes(ex.id)}
                              onClick={event => {
                                event.stopPropagation();
                                setFavorites(ids => ids.includes(ex.id) ? ids.filter(id => id !== ex.id) : [...ids, ex.id]);
                              }}
                              className="grid place-items-center size-11 shrink-0 rounded-full bg-white/5 text-zinc-400 aria-pressed:text-rose-400 aria-pressed:bg-rose-500/15">
                              <Heart size={19} fill={favorites.includes(ex.id) ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {ex.equipmentEs.slice(0, 3).map((eq) => (
                              <span
                                key={eq}
                                className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/[0.05] text-zinc-300 border border-white/[0.06]"
                              >
                                {eq}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredExercises.length > visibleLimit && (
                  <div className="flex justify-center pt-2">
                    <button
                      onClick={() => setVisibleLimit((n) => n + 48)}
                      className="px-6 py-3 rounded-full glass-card hover:border-orange-500/40 text-xs font-bold text-orange-400 cursor-pointer transition"
                    >
                      Cargar más ejercicios ({filteredExercises.length - visibleLimit} restantes)
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Floating Sticky Routine Pill when exercises are marked */}
            {routineItems.length > 0 && (
              <div className="hidden lg:block fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-30">
                <button
                  onClick={() => setActiveTab('routine')}
                  className="px-5 py-3 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 ember-glow text-black text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer active:scale-95 transition"
                >
                  <ListChecks className="w-4 h-4" />
                  Mi Rutina ({routineItems.length})
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== MI RUTINA ==================== */}
        {!loading && !error && activeTab === 'routine' && (
          <div className="flex flex-col gap-5 max-w-4xl mx-auto">
            {/* Saved Routines Switcher */}
            <div className="glass-card rounded-3xl p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {routines.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setActiveRoutineId(r.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition border flex items-center gap-1.5 ${
                        r.id === activeRoutine.id
                          ? 'bg-orange-500 text-black border-orange-400'
                          : 'bg-black/45 text-zinc-300 border-white/10 hover:text-white'
                      }`}
                    >
                      <span>{r.name}</span>
                      <span className="text-[10px] font-mono opacity-80">({r.items.length})</span>
                    </button>
                  ))}
                  <button
                    onClick={() => setShowNewRoutineInput((v) => !v)}
                    className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-orange-400 border border-dashed border-orange-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" /> Nueva
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowPresets((v) => !v)}
                    className="text-xs font-bold text-orange-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Plantillas
                    {showPresets ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {routines.length > 1 && (
                    <button
                      onClick={() => deleteRoutine(activeRoutine.id)}
                      className="text-xs text-rose-400 hover:underline cursor-pointer"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </div>

              {showNewRoutineInput && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRoutineName}
                    onChange={(e) => setNewRoutineName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && createNewRoutine()}
                    placeholder="Nombre (ej. Lunes Pecho y Espalda)"
                    className="flex-1 px-4 py-2 rounded-full bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                  <button
                    onClick={createNewRoutine}
                    className="px-5 py-2 rounded-full bg-orange-500 text-black text-xs font-black cursor-pointer"
                  >
                    Crear
                  </button>
                </div>
              )}

              {showPresets && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-white/8">
                  {PRESET_ROUTINE_SPECS.map((spec) => (
                    <button
                      key={spec.id}
                      onClick={() => loadPresetRoutine(spec)}
                      className="text-left p-3 rounded-2xl bg-black/45 hover:bg-orange-500/10 border border-white/8 hover:border-orange-500/40 transition cursor-pointer flex flex-col gap-1"
                    >
                      <span className="font-bold text-xs text-white">{spec.name}</span>
                      <span className="text-[10px] font-mono text-orange-400">{spec.tag}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Active Routine Launch Banner + Quick Timer */}
            {routineItems.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                <div className="md:col-span-7 glass-card border-orange-500/35 rounded-3xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase tracking-widest text-orange-400 font-black">
                        RUTINA ACTIVA
                      </span>
                      <h2 className="font-display text-3xl font-extrabold uppercase text-white leading-none mt-1">
                        {activeRoutine.name}
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">
                        {routineItems.length} ejercicios ·{' '}
                        {routineItems.reduce((a, b) => a + (b.sets || 0), 0)} series totales
                      </p>
                    </div>
                    <Flame className="w-7 h-7 text-orange-500 shrink-0" />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setGuidedModeOpen(true)}
                      className="flex-1 py-3 px-5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 ember-glow hover:brightness-110 active:scale-[0.98] text-black text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <Play className="w-4 h-4 fill-black" /> Iniciar Entreno Guiado
                    </button>
                    <button
                      onClick={copyRoutineSummary}
                      className="px-4 py-3 rounded-full bg-white/8 hover:bg-white/12 border border-white/10 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedBanner ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedBanner ? '¡Copiada!' : 'Copiar'}
                    </button>
                  </div>
                </div>

                {/* Quick Rest Timer */}
                <div className="md:col-span-5 glass-card rounded-3xl p-5 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold flex items-center gap-1.5">
                      <Timer className="w-4 h-4 text-orange-500" /> Descanso rápido
                    </span>
                    <span className="text-3xl font-mono font-black text-white">
                      {formatTime(timerSeconds)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[60, 90, 120].map((sec) => (
                      <button
                        key={sec}
                        onClick={() => startTimer(sec)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-bold cursor-pointer transition border ${
                          timerInitial === sec && timerRunning
                            ? 'bg-orange-500 text-black border-orange-400'
                            : 'bg-black/45 text-zinc-200 border-white/10 hover:border-white/20'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                    {timerSeconds > 0 && (
                      <>
                        <button
                          onClick={toggle}
                          className="p-2 rounded-full bg-orange-500/20 text-orange-300 cursor-pointer"
                        >
                          {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => {
                            startTimer(0);
                          }}
                          className="p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Routine Muscle Coverage */}
            {routineItems.length > 0 && (
              <div className="glass-card rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex flex-col gap-2 text-center sm:text-left">
                  <span className="text-[10px] uppercase tracking-widest font-extrabold text-zinc-400">
                    Músculos implicados en esta rutina
                  </span>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-1.5">
                    {routineTargetedMuscles.primary.map((m) => (
                      <span
                        key={m}
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30"
                      >
                        {muscleLabelsEs[m] || m}
                      </span>
                    ))}
                    {routineTargetedMuscles.secondary.map((m) => (
                      <span
                        key={m}
                        className="text-[11px] px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/25"
                      >
                        {muscleLabelsEs[m] || m}
                      </span>
                    ))}
                  </div>
                </div>
                <MuscleMap
                  primaryMuscles={routineTargetedMuscles.primary}
                  secondaryMuscles={routineTargetedMuscles.secondary}
                  scale={0.48}
                  compact
                />
              </div>
            )}

            {/* Exercise List */}
            {routineItems.length === 0 ? (
              <div className="glass-card rounded-3xl p-12 text-center flex flex-col items-center gap-3">
                <Dumbbell className="w-10 h-10 text-zinc-600" />
                <p className="font-display text-2xl font-bold uppercase text-white">Tu rutina está vacía</p>
                <p className="text-xs text-zinc-400 max-w-sm">
                  Ve al catálogo para marcar tus ejercicios favoritos o carga una plantilla arriba.
                </p>
                <button
                  onClick={() => setActiveTab('catalog')}
                  className="mt-1 px-6 py-3 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 ember-glow text-black text-xs font-black uppercase tracking-wider cursor-pointer"
                >
                  Explorar catálogo
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {routineItems.map((item, idx) => {
                  const ex = exercisesById.get(item.exerciseId);
                  if (!ex) return null;
                  const swaps = alternatives(ex, exercises, homeEquipment, routineItems);
                  const doneCount = (item.completedSets || []).filter(Boolean).length;

                  return (
                    <div key={item.exerciseId} className="glass-card rounded-3xl p-4 flex flex-col gap-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {ex.posterUrl ? (
                            <img
                              src={ex.posterUrl}
                              alt={ex.name}
                              onClick={() => setModalExercise(ex)}
                              className="w-14 h-14 rounded-2xl object-cover bg-black border border-white/10 shrink-0 cursor-pointer"
                            />
                          ) : (
                            <span className="w-10 h-10 rounded-2xl bg-orange-500/20 text-orange-400 font-mono text-xs font-black flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono font-bold text-orange-400">#{idx + 1}</span>
                              <h4 className="font-bold text-white text-sm truncate">{ex.name}</h4>
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                              {ex.mainMuscleEs} · {ex.equipmentEs.join(', ')}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => setModalExercise(ex)}
                            className="p-2 rounded-full bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 cursor-pointer"
                            title="Ver vídeo 3D"
                          >
                            <Video className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => moveRoutineItem(idx, -1)}
                            disabled={idx === 0}
                            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => moveRoutineItem(idx, 1)}
                            disabled={idx === routineItems.length - 1}
                            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => removeRoutineItem(item.exerciseId)}
                            className="p-2 rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {swaps.length > 0 && <select aria-label={'Sustituir ' + ex.name} value="" onChange={event => replaceExercise(idx, event.target.value)}
                        className="w-full rounded-xl bg-zinc-900 p-3 text-xs font-bold text-orange-300 border border-white/10">
                        <option value="">Cambiar ejercicio · {swaps.length} alternativas</option>
                        {swaps.map(other => <option key={other.id} value={other.id}>{other.name} · {other.equipmentEs.join(', ')}</option>)}
                      </select>}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <label className="flex flex-col gap-1 bg-black/45 border border-white/8 rounded-2xl px-3 py-2">
                          <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">Series</span>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={item.sets}
                            onChange={(e) => updateRoutineItem(item.exerciseId, 'sets', e.target.value)}
                            className="bg-transparent text-sm font-mono font-bold text-white focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1 bg-black/45 border border-white/8 rounded-2xl px-3 py-2">
                          <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">{item.kind === 'cardio' ? 'Tiempo' : 'Reps'}</span>
                          <input
                            type="text"
                            placeholder={item.kind === 'cardio' ? 'Ej. 15 min' : ''} value={item.reps}
                            onChange={(e) => updateRoutineItem(item.exerciseId, 'reps', e.target.value)}
                            className="bg-transparent text-sm font-mono font-bold text-white focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1 bg-black/45 border border-white/8 rounded-2xl px-3 py-2">
                          <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">{item.kind === 'cardio' ? 'Distancia' : 'Peso / carga'}</span>
                          <input
                            type="text"
                            placeholder={item.kind === 'cardio' ? 'Ej. 3 km' : ''} value={item.weight}
                            onChange={(e) => updateRoutineItem(item.exerciseId, 'weight', e.target.value)}
                            className="bg-transparent text-sm font-mono font-bold text-white focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1 bg-black/45 border border-white/8 rounded-2xl px-3 py-2">
                          <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">Descanso (s)</span>
                          <input
                            type="number"
                            min={0}
                            max={300}
                            step={15}
                            value={item.restSec ?? 90}
                            onChange={(e) => updateRoutineItem(item.exerciseId, 'restSec', Math.max(0, Math.min(300, Number(e.target.value))))}
                            className="bg-transparent text-sm font-mono font-bold text-white focus:outline-none"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/6">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {Array.from({ length: item.sets }, (_, sIdx) => {
                            const done = item.completedSets?.[sIdx] || false;
                            return (
                              <button
                                key={sIdx}
                                onClick={() => toggleCompletedSet(item.exerciseId, sIdx)}
                                className={`px-3 py-1 rounded-full text-xs font-mono font-bold flex items-center gap-1 cursor-pointer transition border ${
                                  done
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                    : 'bg-black/40 text-zinc-400 border-white/8 hover:text-white'
                                }`}
                              >
                                {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                                S{sIdx + 1}
                              </button>
                            );
                          })}
                        </div>
                        <span className="text-[11px] font-mono text-zinc-500">
                          {doneCount}/{item.sets} hechas
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== CUERPO & PROGRESO ==================== */}
        {!loading && !error && activeTab === 'body' && (
          <div className="max-w-3xl mx-auto">
            {awards.length > 0 && <div role="status" className="record-banner mb-5 rounded-3xl p-5 bg-orange-400 text-black">
              <h3 className="flex items-center gap-2 text-xl font-black"><Trophy/> ¡Nuevo récord de carga!</h3>
              {awards.map((a,i) => <p key={i} className="font-bold">{a.name} · {a.old} → {a.load} kg</p>)}
              <button className="mt-2 underline" onClick={() => setAwards([])}>Cerrar</button>
            </div>}
            <HistoryView
              measurements={measurements}
              saveMeasurements={next => persist(STORAGE_KEYS.MEASUREMENTS, next, setMeasurements)}
              backup={<Backup data={{
                ROUTINES: routines, ACTIVE_ROUTINE_ID: activeRoutine.id, HOME_EQUIP: homeEquipment,
                ONLY_HOME: onlyMyEquipment, HISTORY: history, FAVORITES: favorites, PLAN: plan, MEASUREMENTS: measurements
              }}/>}
              history={history}
              muscleLabelsEs={muscleLabelsEs}
              onSelectMuscleFromBody={(m) => {
                setSelectedMuscle(m);
                setActiveTab('catalog');
              }}
              onDeleteSession={id => {
                if (confirm('¿Eliminar esta sesión del historial?')) {
                  setAwards([]);
                  setHistory(prev => prev.filter(s => s.id !== id));
                }
              }}
              onClearHistory={() => {
                if (confirm('¿Borrar todo el historial? También se perderán las gráficas y marcas de fuerza.')) {
                  setAwards([]);
                  setHistory([]);
                }
              }}
            />
          </div>
        )}
        <footer className="text-center text-xs text-zinc-400 mt-8">
          Datos adaptados de <a className="underline" href="https://movekit.com">MoveKit</a> · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </footer>
      </main>

      {/* ==================== MODAL: MI GIMNASIO EN CASA ==================== */}
      {showHomeGymModal && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowHomeGymModal(false)}
        >
          <div
            className="glass-card w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-orange-400">
                  CONFIGURACIÓN
                </span>
                <h3 className="font-display text-2xl font-extrabold uppercase text-white leading-none mt-0.5">
                  MI GIMNASIO EN CASA
                </h3>
              </div>
              <button
                onClick={() => setShowHomeGymModal(false)}
                className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between bg-black/45 border border-white/8 rounded-2xl p-3">
              <div>
                <div className="text-xs font-bold text-white">Filtrar por mi equipo</div>
                <div className="text-[11px] text-zinc-400">
                  Oculta ejercicios que necesiten aparatos que no tienes
                </div>
              </div>
              <button
                onClick={() => setOnlyMyEquipment((v) => !v)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-black cursor-pointer transition ${
                  onlyMyEquipment ? 'bg-orange-500 text-black' : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {onlyMyEquipment ? 'ACTIVADO' : 'DESACTIVADO'}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {allEquipmentKeys.map((eqKey) => {
                const active = homeEquipment.includes(eqKey);
                return (
                  <button
                    key={eqKey}
                    aria-pressed={active}
                    onClick={() => toggleHomeEquipmentItem(eqKey)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition border flex items-center gap-1.5 ${
                      active
                        ? 'bg-orange-500/20 text-orange-200 border-orange-500/45'
                        : 'bg-black/45 text-zinc-500 border-white/8 hover:text-zinc-300'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-orange-400" />}
                    {equipLabelsEs[eqKey] || eqKey}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/8">
              <button
                onClick={() => setHomeEquipment(DEFAULT_HOME_EQUIPMENT)}
                className="text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Restaurar equipo inicial
              </button>
              <button
                onClick={() => setShowHomeGymModal(false)}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 text-black text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                Listo ({homeFilteredPool.length} ejercicios)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL DE EJERCICIO (VÍDEO 3D + MAPA MUSCULAR) ==================== */}
      {modalExercise && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalExercise(null)}
        >
          <div
            className="glass-card w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
                  {modalExercise.name}
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {modalExercise.primaryMusclesEs.map((m) => (
                    <span
                      key={m}
                      className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30"
                    >
                      {m}
                    </span>
                  ))}
                  {modalExercise.secondaryMusclesEs.map((m) => (
                    <span
                      key={m}
                      className="text-[11px] px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/25"
                    >
                      {m}
                    </span>
                  ))}
                  {modalExercise.equipmentEs.map((eq) => (
                    <span
                      key={eq}
                      className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/6 text-zinc-300 border border-white/10"
                    >
                      {eq}
                    </span>
                  ))}
                  {modalExercise.met && (
                    <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                      MET {modalExercise.met}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setModalExercise(null)}
                className="p-2 rounded-full bg-white/8 hover:bg-white/15 text-zinc-300 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalExercise.videoUrl && <VideoPlayer
              src={modalExercise.videoUrl}
              poster={modalExercise.posterUrl}
              title={modalExercise.name}
            />}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-black/50 rounded-3xl p-4 border border-white/8">
              <div className="sm:col-span-7 flex flex-col gap-1.5">
                <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-orange-400">
                  Músculos implicados y técnica
                </h4>
                <p className="text-xs text-zinc-200 leading-relaxed">
                  {modalExercise.description || 'Realiza el movimiento de forma controlada manteniendo la postura estable.'}
                </p>
                {modalExercise.isUnilateral && (
                  <span className="text-[11px] text-orange-300 font-semibold mt-1">
                    ⚡ Ejercicio unilateral (mismo trabajo en cada lado)
                  </span>
                )}
              </div>
              <div className="sm:col-span-5 flex justify-center">
                <MuscleMap
                  primaryMuscles={modalExercise.primaryMuscles}
                  secondaryMuscles={modalExercise.secondaryMuscles}
                  scale={0.54}
                />
              </div>
            </div>

            <button
              onClick={() => {
                toggleExerciseInRoutine(modalExercise);
                setModalExercise(null);
              }}
              className={`w-full py-3.5 rounded-full text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer transition active:scale-[0.98] ${
                isInRoutine(modalExercise.id)
                  ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35'
                  : 'bg-gradient-to-r from-orange-500 to-rose-500 ember-glow hover:brightness-110 text-black'
              }`}
            >
              {isInRoutine(modalExercise.id) ? (
                <>
                  <Trash2 className="w-4 h-4" /> Quitar de «{activeRoutine.name}»
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 stroke-[3]" /> Añadir a «{activeRoutine.name}»
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODO ENTRENAMIENTO GUIADO ==================== */}
      {guidedModeOpen && (
        <GuidedWorkout
          routineName={activeRoutine.name}
          items={routineItems}
          exercisesById={exercisesById}
          history={history}
          onToggleSet={toggleCompletedSet}
          onUpdateItem={updateRoutineItem}
          onFinishWorkout={handleFinishGuidedWorkout}
          circuit={activeRoutine.circuit}
          initialElapsed={activeRoutine.elapsedSec || 0}
          onClose={elapsed => {
            saveElapsed(elapsed);
            setGuidedModeOpen(false);
          }}
        />
      )}

      {/* FLOATING PILL MOBILE BOTTOM NAV */}
      <nav className="lg:hidden fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 bg-[#101015]/92 backdrop-blur-xl border border-white/12 rounded-full px-2 py-1.5 flex items-center justify-around shadow-2xl shadow-black/90">
        {[
          { id: 'home', label: 'Inicio', icon: Home },
          { id: 'catalog', label: 'Catálogo', icon: LayoutGrid },
          { id: 'routine', label: 'Rutina', icon: ListChecks, badge: routineItems.length },
          { id: 'plan', label: 'Plan', icon: CalendarDays },
          { id: 'body', label: 'Cuerpo', icon: Activity }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center gap-0.5 flex-1 py-2 rounded-full text-[11px] font-bold cursor-pointer transition ${
                active ? 'bg-white/12 text-orange-400' : 'text-zinc-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span className="absolute top-0.5 right-2 w-4 h-4 rounded-full bg-orange-500 text-black text-[9px] font-black flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
