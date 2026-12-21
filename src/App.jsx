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
  Star
} from 'lucide-react';
import {
  MOVEKIT_EXERCISES_URL,
  MOVEKIT_ES_URL,
  DEFAULT_HOME_EQUIPMENT,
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
import { playFinishChime } from './utils/sound';

const STORAGE_KEYS = {
  ROUTINES: 'ironhome_pro_routines_v1',
  ACTIVE_ROUTINE_ID: 'ironhome_pro_active_routine_v1',
  HOME_EQUIP: 'ironhome_pro_home_equip_v3',
  ONLY_HOME: 'ironhome_pro_only_home_v1',
  HISTORY: 'ironhome_pro_history_v1'
};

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

export default function App() {
  const [exercises, setExercises] = useState([]);
  const [muscleLabelsEs, setMuscleLabelsEs] = useState(MUSCLE_ES_FALLBACK);
  const [equipLabelsEs, setEquipLabelsEs] = useState(EQUIPMENT_ES_FALLBACK);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'catalog' | 'routine' | 'body'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('Todos');
  const [selectedEquips, setSelectedEquips] = useState([]); // multi-select equipment filter (empty = all)
  const [selectedDifficulty, setSelectedDifficulty] = useState('Todos');
  const [showBodyMap, setShowBodyMap] = useState(true);
  const [showHomeGymModal, setShowHomeGymModal] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(48);

  const [homeEquipment, setHomeEquipment] = useState(() =>
    loadJSON(STORAGE_KEYS.HOME_EQUIP, DEFAULT_HOME_EQUIPMENT)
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

  const [modalExercise, setModalExercise] = useState(null);
  const [guidedModeOpen, setGuidedModeOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [copiedBanner, setCopiedBanner] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerInitial, setTimerInitial] = useState(90);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines)); } catch {}
  }, [routines]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.ACTIVE_ROUTINE_ID, JSON.stringify(activeRoutineId)); } catch {}
  }, [activeRoutineId]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.HOME_EQUIP, JSON.stringify(homeEquipment)); } catch {}
  }, [homeEquipment]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.ONLY_HOME, JSON.stringify(onlyMyEquipment)); } catch {}
  }, [onlyMyEquipment]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history)); } catch {}
  }, [history]);

  useEffect(() => {
    if (!timerRunning) return;
    if (timerSeconds <= 0) {
      setTimerRunning(false);
      playFinishChime();
      return;
    }
    const id = setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerSeconds]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2400);
  };

  const fetchCatalog = async () => {
    setLoading(true);
    setError('');
    try {
      const [exRes, esRes] = await Promise.all([fetch(MOVEKIT_EXERCISES_URL), fetch(MOVEKIT_ES_URL)]);
      if (!exRes.ok) throw new Error(`HTTP ${exRes.status}`);
      const exData = await exRes.json();
      const esData = esRes.ok ? await esRes.json() : {};

      const mEs = { ...MUSCLE_ES_FALLBACK, ...(esData.muscles || {}) };
      const eEs = { ...EQUIPMENT_ES_FALLBACK, ...(esData.equipment || {}) };
      eEs['Home Multi-Gym'] = 'Máquina multiusos';
      eEs['Cable Machine'] = 'Polea / Multiusos';
      eEs['Smith Machine'] = 'Máquina Smith';
      eEs['Commercial Machine'] = 'Máquinas de gimnasio';
      eEs['Cardio Machine'] = 'Cardio (cinta/bici/remo)';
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
  }, [searchQuery, selectedMuscle, selectedEquips, selectedDifficulty, onlyMyEquipment, homeEquipment]);

  const exercisesById = useMemo(() => {
    const map = new Map();
    exercises.forEach((ex) => map.set(ex.id, ex));
    return map;
  }, [exercises]);

  const activeRoutine = useMemo(() => {
    return routines.find((r) => r.id === activeRoutineId) || routines[0];
  }, [routines, activeRoutineId]);

  const routineItems = activeRoutine?.items || [];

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
    const q = searchQuery.trim().toLowerCase();
    return homeFilteredPool.filter((ex) => {
      if (selectedMuscle !== 'Todos' && !ex.primaryMuscles.includes(selectedMuscle)) return false;
      if (selectedEquips.length > 0 && !selectedEquips.every((eq) => ex.equipment.includes(eq))) return false;
      if (selectedDifficulty !== 'Todos' && ex.difficulty !== selectedDifficulty) return false;
      if (q) {
        const haystack = [
          ex.name,
          ex.englishName,
          ...ex.aliases,
          ...ex.primaryMusclesEs,
          ...ex.equipmentEs
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [homeFilteredPool, selectedMuscle, selectedEquips, selectedDifficulty, searchQuery]);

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
      prev.map((r) => (r.id === activeRoutine.id ? { ...r, items: updater(r.items) } : r))
    );
  };

  const isInRoutine = (id) => routineItems.some((r) => r.exerciseId === id);

  const toggleExerciseInRoutine = (ex) => {
    const exists = isInRoutine(ex.id);
    updateActiveRoutineItems((items) => {
      if (exists) return items.filter((r) => r.exerciseId !== ex.id);
      return [
        ...items,
        {
          exerciseId: ex.id,
          sets: 3,
          reps: '10-12',
          weight: ex.equipment.every((e) => e === 'Bodyweight') ? 'Corporal' : '10 kg',
          restSec: 90,
          completedSets: [false, false, false]
        }
      ];
    });
    showToast(exists ? `Quitado: ${ex.name}` : `Añadido a «${activeRoutine.name}»`);
  };

  const updateRoutineItem = (exerciseId, field, value) => {
    updateActiveRoutineItems((items) =>
      items.map((item) => {
        if (item.exerciseId !== exerciseId) return item;
        if (field === 'sets') {
          const numSets = Math.max(1, Math.min(10, Number(value) || 1));
          const nextCompleted = Array.from({ length: numSets }, (_, i) => item.completedSets?.[i] || false);
          return { ...item, sets: numSets, completedSets: nextCompleted };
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
        return { ...item, completedSets: nextCompleted };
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

  const deleteRoutine = (id) => {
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
      setRoutines((prev) => prev.map((r) => (r.id === existing.id ? { ...r, items } : r)));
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

  const copyRoutineSummary = () => {
    const lines = [`🔥 ${activeRoutine.name.toUpperCase()} - IRONHOME PRO`, ''];
    routineItems.forEach((item, i) => {
      const ex = exercisesById.get(item.exerciseId);
      if (!ex) return;
      lines.push(`${i + 1}. ${ex.name} (${ex.mainMuscleEs})`);
      lines.push(`   ${item.sets} series × ${item.reps} reps | Peso: ${item.weight} | Descanso: ${item.restSec || 90}s`);
    });
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedBanner(true);
    setTimeout(() => setCopiedBanner(false), 2000);
  };

  const handleFinishGuidedWorkout = (sessionSummary) => {
    setHistory((prev) => [sessionSummary, ...prev]);
    updateActiveRoutineItems((items) =>
      items.map((it) => ({ ...it, completedSets: Array(it.sets).fill(false) }))
    );
    setGuidedModeOpen(false);
    setActiveTab('body');
    showToast('¡Entrenamiento guardado! Mapa muscular actualizado');
  };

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

  const startTimer = (sec) => {
    setTimerInitial(sec);
    setTimerSeconds(sec);
    setTimerRunning(true);
  };

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 font-sans pb-28">
      {/* EPIC SPLASH SCREEN */}
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-[#050507]/85 backdrop-blur-xl border-b border-white/[0.06]">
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
          <div className="hidden sm:flex items-center gap-1 bg-zinc-950/90 p-1 rounded-full border border-white/[0.08] shadow-inner">
            {[
              { id: 'home', label: 'Inicio', icon: Home },
              { id: 'catalog', label: 'Catálogo', icon: LayoutGrid },
              { id: 'routine', label: 'Mi Rutina', icon: ListChecks, badge: routineItems.length },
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

      {/* TOAST */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-orange-500 text-black text-xs font-black shadow-2xl shadow-orange-500/40 border border-white/20">
          {toastMsg}
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
        {/* LOADING / ERROR */}
        {loading && (
          <div className="glass-card rounded-3xl p-14 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-9 h-9 text-orange-500 animate-spin" />
            <p className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              Preparando tu gimnasio casero...
            </p>
            <p className="text-xs text-zinc-400">Cargando 697 ejercicios en español y animaciones 3D.</p>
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

        {/* ==================== INICIO (FLAGSHIP DASHBOARD) ==================== */}
        {!loading && !error && activeTab === 'home' && (
          <div className="flex flex-col gap-6 max-w-4xl mx-auto">
            {/* Greeting + Minimal 7-Day Activity Strip */}
            <div className="flex flex-col gap-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-orange-400">
                    ENTRENAMIENTO EN CASA
                  </span>
                  <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white leading-none mt-1">
                    ¡A DARLE CAÑA HOY!
                  </h2>
                </div>
                <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900/90 border border-white/10">
                  <Flame className="w-4 h-4 text-orange-500" />
                  <span className="text-xs font-mono font-bold text-white">{history.length} sesiones</span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2.5">
                {weekStrip.map((d) => (
                  <div key={d.key} className="flex flex-col items-center gap-1.5">
                    <div
                      className={`w-full h-1.5 rounded-full transition-all ${
                        d.trained
                          ? 'bg-gradient-to-r from-orange-500 to-rose-500 shadow-sm shadow-orange-500/50'
                          : d.isToday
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
                  </div>
                ))}
              </div>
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
                    <Star className="w-3 h-3 fill-orange-400 text-orange-400" /> ENTRENO DE HOY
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
                        {routineItems.length > 0 ? `${routineItems.length} ejercicios` : '6 ejercicios'}
                      </span>
                      <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md text-zinc-100 border border-white/10">
                        {routineItems.length > 0
                          ? `${routineItems.reduce((a, b) => a + (b.sets || 0), 0)} series`
                          : '45 min'}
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
                          <Play className="w-4 h-4 fill-black" /> EMPEZAR AHORA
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
                <div className="self-center md:self-auto bg-black/55 backdrop-blur-md border border-white/10 rounded-3xl px-4 py-3 shrink-0">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar ejercicio (press, dominadas, curl, sentadilla)..."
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

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  <button
                    onClick={() => setOnlyMyEquipment((v) => !v)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition border ${
                      onlyMyEquipment
                        ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                        : 'bg-black/50 text-zinc-300 border-white/10'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {onlyMyEquipment ? 'Mi equipo' : 'Todos (697)'}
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
                    {showBodyMap ? 'Ocultar mapa' : 'Mapa SVG'}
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
                      <strong className="text-white font-mono">{filteredExercises.length}</strong> resultados
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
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

                {(selectedMuscle !== 'Todos' || selectedEquips.length > 0 || selectedDifficulty !== 'Todos' || searchQuery) && (
                  <div className="pt-2 border-t border-white/6 flex justify-end">
                    <button
                      onClick={() => {
                        setSelectedMuscle('Todos');
                        setSelectedEquips([]);
                        setSelectedDifficulty('Todos');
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
                <p className="text-xs text-zinc-500">Prueba a quitar algún filtro o cambiar a «Todos (697)».</p>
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
                        <div className="relative aspect-[16/10] bg-black overflow-hidden flex items-center justify-center">
                          {ex.posterUrl ? (
                            <img
                              src={ex.posterUrl}
                              alt={ex.name}
                              loading="lazy"
                              className="w-full h-full object-contain bg-black group-hover:scale-105 transition duration-500"
                            />
                          ) : (
                            <Video className="w-8 h-8 text-zinc-700" />
                          )}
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

                          <span className="absolute bottom-2 right-2.5 text-[10px] font-medium px-2 py-0.5 rounded-full bg-black/70 text-zinc-300 border border-white/10">
                            {ex.difficultyEs}
                          </span>
                        </div>

                        <div className="px-4 pb-4 pt-2 flex flex-col gap-2">
                          <h3 className="font-bold text-sm text-white leading-snug line-clamp-2 group-hover:text-orange-400 transition">
                            {ex.name}
                          </h3>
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
              <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-30">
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
                          onClick={() => setTimerRunning((r) => !r)}
                          className="p-2 rounded-full bg-orange-500/20 text-orange-300 cursor-pointer"
                        >
                          {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => {
                            setTimerRunning(false);
                            setTimerSeconds(0);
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
                          <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">Reps</span>
                          <input
                            type="text"
                            value={item.reps}
                            onChange={(e) => updateRoutineItem(item.exerciseId, 'reps', e.target.value)}
                            className="bg-transparent text-sm font-mono font-bold text-white focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1 bg-black/45 border border-white/8 rounded-2xl px-3 py-2">
                          <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">Peso</span>
                          <input
                            type="text"
                            value={item.weight}
                            onChange={(e) => updateRoutineItem(item.exerciseId, 'weight', e.target.value)}
                            className="bg-transparent text-sm font-mono font-bold text-white focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-1 bg-black/45 border border-white/8 rounded-2xl px-3 py-2">
                          <span className="text-[9px] uppercase tracking-widest text-zinc-500 font-bold">Descanso (s)</span>
                          <input
                            type="number"
                            min={15}
                            max={300}
                            step={15}
                            value={item.restSec || 90}
                            onChange={(e) => updateRoutineItem(item.exerciseId, 'restSec', Number(e.target.value) || 60)}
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
            <HistoryView
              history={history}
              muscleLabelsEs={muscleLabelsEs}
              onSelectMuscleFromBody={(m) => {
                setSelectedMuscle(m);
                setActiveTab('catalog');
              }}
              onDeleteSession={(id) => setHistory((prev) => prev.filter((s) => s.id !== id))}
              onClearHistory={() => setHistory([])}
            />
          </div>
        )}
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
            className="glass-card w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 max-h-[92vh] overflow-y-auto"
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

            <VideoPlayer
              src={modalExercise.videoUrl}
              poster={modalExercise.posterUrl}
              title={modalExercise.name}
            />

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
          onToggleSet={toggleCompletedSet}
          onUpdateItem={updateRoutineItem}
          onFinishWorkout={handleFinishGuidedWorkout}
          onClose={() => setGuidedModeOpen(false)}
        />
      )}

      {/* FLOATING PILL MOBILE BOTTOM NAV */}
      <nav className="sm:hidden fixed bottom-3 left-3 right-3 z-30 bg-[#101015]/92 backdrop-blur-xl border border-white/12 rounded-full px-2 py-1.5 flex items-center justify-around shadow-2xl shadow-black/90">
        {[
          { id: 'home', label: 'Inicio', icon: Home },
          { id: 'catalog', label: 'Catálogo', icon: LayoutGrid },
          { id: 'routine', label: 'Rutina', icon: ListChecks, badge: routineItems.length },
          { id: 'body', label: 'Cuerpo', icon: Activity }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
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
