import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Check, Trash2, Dumbbell, X, Search,  TrendingUp, Clock, CheckCircle} from 'lucide-react';
import { FireworksBackground } from '@/components/animate-ui/components/backgrounds/fireworks';
import {
  createSession,
  updateSession,
  fetchExercises,
  fetchTemplate,
  addSessionExercise,
  removeSessionExercise,
  addSet,
  deleteSet,
} from '../../api/workouts';
import type { Exercise, WorkoutSet, TemplateExercise } from '../../api/workouts';
import { useAuthStore } from '../../stores/authStore';

function formatElapsed(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function formatApiError(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as Record<string, unknown>;
    if ('detail' in e) return String(e.detail);
    return Object.entries(e)
      .map(([f, m]) => `${f}: ${Array.isArray(m) ? m.join(', ') : m}`)
      .join(' | ');
  }
  return String(err);
}

function useCountUp(target: number, duration: number, trigger: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!trigger) { setValue(0); return; }
    const start = performance.now();
    let id: number;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round((1 - Math.pow(1 - t, 3)) * target));
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [trigger, target, duration]);
  return value;
}

interface ActiveExercise {
  seId: string;
  exercise: Exercise;
  sets: WorkoutSet[];
}

interface PendingSet {
  weight: string;
  reps: string;
}

export default function WorkoutLogger() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const accessToken = useAuthStore((s) => s.accessToken);

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [sessionName, setSessionName] = useState('');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [templateExercises, setTemplateExercises] = useState<TemplateExercise[]>([]);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [exercises, setExercises] = useState<ActiveExercise[]>([]);
  const [elapsed, setElapsed] = useState(0);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pickerLoading, setPickerLoading] = useState(false);
  const [addingExerciseId, setAddingExerciseId] = useState<string | null>(null);

  const [pendingSets, setPendingSets] = useState<Record<string, PendingSet>>({});
  const [loggingSetId, setLoggingSetId] = useState<string | null>(null);
  const [summaryStep, setSummaryStep] = useState(1);

  const REST_DURATION = 90;
  const [restSecondsLeft, setRestSecondsLeft] = useState<number | null>(null);
  const [restTotal, setRestTotal] = useState(REST_DURATION);

  const REST_R = 40;
  const REST_CIRC = 2 * Math.PI * REST_R;

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (restSecondsLeft === null) return;
    if (restSecondsLeft <= 0) { setRestSecondsLeft(null); return; }
    const id = setTimeout(() => setRestSecondsLeft((s) => s !== null ? s - 1 : null), 1000);
    return () => clearTimeout(id);
  }, [restSecondsLeft]);

  useEffect(() => {
    if (phase !== 'active') return;
    intervalRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [phase]);

  useEffect(() => {
    const templateId = searchParams.get('template');
    if (!accessToken || !templateId) return;
    (async () => {
      try {
        const tmpl = await fetchTemplate(accessToken, templateId);
        setSessionName(tmpl.name);
        setTemplateExercises(tmpl.template_exercises.slice().sort((a, b) => a.order - b.order));
      } catch { /* non-critical — user can still name session manually */ }
    })();
  }, [accessToken, searchParams]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(exerciseSearch), 400);
    return () => clearTimeout(t);
  }, [exerciseSearch]);

  useEffect(() => {
    if (!pickerOpen || !accessToken) return;
    setPickerLoading(true);
    fetchExercises(accessToken, { search: debouncedSearch || undefined })
      .then((res) => setAllExercises(res.results))
      .catch(() => {})
      .finally(() => setPickerLoading(false));
  }, [pickerOpen, debouncedSearch, accessToken]);

  async function handleStart() {
    if (!accessToken) return;
    setStarting(true);
    setError(null);
    try {
      const session = await createSession(accessToken, {
        name: sessionName.trim() || 'Workout',
        started_at: new Date().toISOString(),
      });
      setSessionId(session.id);

      const added: ActiveExercise[] = [];
      for (const te of templateExercises) {
        try {
          const se = await addSessionExercise(accessToken, session.id, {
            exercise_id: te.exercise.id,
          });
          added.push({ seId: se.id, exercise: se.exercise, sets: se.sets });
        } catch { /* skip failed exercises */ }
      }
      setExercises(added);
      setPhase('active');
    } catch (err) {
      setError(err);
    } finally {
      setStarting(false);
    }
  }

  async function handleAddExercise(exercise: Exercise) {
    if (!accessToken || !sessionId) return;
    setAddingExerciseId(exercise.id);
    try {
      const se = await addSessionExercise(accessToken, sessionId, {
        exercise_id: exercise.id,
      });
      setExercises((prev) => [...prev, { seId: se.id, exercise: se.exercise, sets: se.sets }]);
      setPickerOpen(false);
      setExerciseSearch('');
    } catch (err) {
      setError(err);
    } finally {
      setAddingExerciseId(null);
    }
  }

  async function handleRemoveExercise(seId: string, exerciseId: string) {
    if (!accessToken || !sessionId) return;
    try {
      await removeSessionExercise(accessToken, sessionId, exerciseId);
      setExercises((prev) => prev.filter((e) => e.seId !== seId));
    } catch (err) {
      setError(err);
    }
  }

  async function handleLogSet(seId: string, exerciseId: string) {
    if (!accessToken || !sessionId) return;
    const pending = pendingSets[seId];
    if (!pending?.weight || !pending?.reps) return;
    const weight = parseFloat(pending.weight);
    const reps = parseInt(pending.reps);
    if (isNaN(weight) || isNaN(reps)) return;

    const ex = exercises.find((e) => e.seId === seId);
    if (!ex) return;

    setLoggingSetId(seId);
    try {
      const set = await addSet(accessToken, sessionId, exerciseId, {
        set_number: ex.sets.length + 1,
        weight_kg: weight,
        reps,
        is_completed: true,
      });
      setExercises((prev) =>
        prev.map((e) => e.seId === seId ? { ...e, sets: [...e.sets, set] } : e)
      );
      setPendingSets((prev) => ({ ...prev, [seId]: { weight: '', reps: '' } }));
      setRestSecondsLeft(REST_DURATION);
      setRestTotal(REST_DURATION);
    } catch (err) {
      setError(err);
    } finally {
      setLoggingSetId(null);
    }
  }

  async function handleDeleteSet(seId: string, exerciseId: string, setId: string) {
    if (!accessToken || !sessionId) return;
    try {
      await deleteSet(accessToken, sessionId, exerciseId, setId);
      setExercises((prev) =>
        prev.map((e) =>
          e.seId === seId ? { ...e, sets: e.sets.filter((s) => s.id !== setId) } : e
        )
      );
    } catch (err) {
      setError(err);
    }
  }

  async function handleFinish() {
    if (!accessToken || !sessionId) return;
    try {
      await updateSession(accessToken, sessionId, { ended_at: new Date().toISOString() });
      setPhase('summary');
    } catch (err) {
      setError(err);
    }
  }

  const totalSets = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const totalVolume = exercises.reduce((sum, ex) =>
    sum + ex.sets.reduce((s, set) => s + parseFloat(set.weight_kg || '0') * (set.reps || 0), 0), 0
  );

  const animatedElapsed = useCountUp(elapsed,                  900, phase === 'summary' && summaryStep === 1);
  const animatedSets    = useCountUp(totalSets,                700, phase === 'summary' && summaryStep === 2);
  const animatedVolume  = useCountUp(Math.round(totalVolume),  700, phase === 'summary' && summaryStep === 3);

  const addedExerciseIds = new Set(exercises.map((e) => e.exercise.id));
  const filteredExercises = allExercises.filter((e) => !addedExerciseIds.has(e.id));

  // ── Summary ────────────────────────────────────────────────────────────────
  if (phase === 'summary') {
    const animatedVolumeLabel = animatedVolume >= 1000
      ? `${(animatedVolume / 1000).toFixed(1)}k kg`
      : `${animatedVolume} kg`;

    return (
      <>
      <FireworksBackground
        className="fixed inset-0 pointer-events-none z-0"
        population={summaryStep === 1 ? 1.5 : 0.5}
        color={summaryStep === 2 ? '#f97316' : summaryStep === 3 ? '#22c55e' : undefined}
      />
      <div onClick={() => summaryStep < 3 ? setSummaryStep((s) => s + 1) : navigate('/dashboard')} className="relative z-10 px-4 max-w-lg mx-auto min-h-screen flex flex-col">

        {/* Centered step content */}
        <div className="flex-1 flex flex-col justify-center items-center text-center">

          {/* Step 1 — Hero + Duration */}
          {summaryStep === 1 && (
            <div className="flex flex-col items-center animate-fade-slide-up">
              <div className="w-20 h-20 rounded-full bg-red-500/15 flex items-center justify-center mb-5 animate-pop-in">
                <CheckCircle size={36} className="text-red-400" />
              </div>
              <h1 className="text-3xl font-bold text-white">Workout Complete!</h1>
              <p className="text-zinc-400 text-sm mt-2 mb-10 animate-subtitle-fade">{sessionName || 'Workout'}</p>
              <Clock size={18} className="text-zinc-500 mb-3 animate-icon-bounce" />
              <p className="text-5xl font-bold text-white tabular-nums animate-number-reveal">{formatElapsed(animatedElapsed)}</p>
              <p className="text-sm text-zinc-500 mt-2 animate-subtitle-fade">Duration</p>
            </div>
          )}

          {/* Step 2 — Sets */}
          {summaryStep === 2 && (
            <div className="w-full animate-card-enter">
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest mb-4 animate-fade-slide-up">Sets Completed</p>
              <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col items-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent pointer-events-none" />
                <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center mb-5 animate-icon-bounce">
                  <Dumbbell size={24} className="text-red-400" />
                </div>
                <p className="text-7xl font-bold text-white tabular-nums animate-number-reveal">{animatedSets}</p>
                <p className="text-zinc-500 text-sm mt-3 animate-subtitle-fade">sets across {exercises.length} exercise{exercises.length !== 1 ? 's' : ''}</p>
              </div>
            </div>
          )}

          {/* Step 3 — Volume */}
          {summaryStep === 3 && (
            <div className="w-full animate-card-enter">
              <p className="text-xs font-medium text-zinc-500 uppercase tracking-widest mb-4 animate-fade-slide-up">Total Volume</p>
              <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col items-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent pointer-events-none" />
                <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center mb-5 animate-icon-bounce">
                  <TrendingUp size={24} className="text-red-400" />
                </div>
                <p className="text-7xl font-bold text-white tabular-nums animate-number-reveal">{animatedVolumeLabel}</p>
                <p className="text-zinc-500 text-sm mt-3 animate-subtitle-fade">total weight lifted</p>
              </div>
            </div>
          )}

        </div>

        {/* Continue / finish prompt — pinned to bottom */}
        <button
          className="mx-auto animate-pulse flex text-lg items-center gap-1.5 text-white hover:text-zinc-300 transition-colors pb-16"
        >
          Tap to continue
          <span className="text-lg leading-none">→</span>
        </button>
      </div>
      </>
    );
  }


  // ── Setup ────────────────────────────────────────────────────────────────
  if (phase === 'setup') {
    return (
      <div className="px-4 py-6 max-w-lg mx-auto">
        <button
          onClick={() => navigate('/workouts')}
          className="flex items-center gap-1.5 text-zinc-500 hover:text-white text-sm mb-6 transition-colors"
        >
          <ArrowLeft size={15} />
          Back
        </button>

        <h1 className="text-2xl font-bold text-white mb-1">New Workout</h1>
        <p className="text-zinc-500 text-sm mb-8">Name your session and start logging.</p>

        {!!error && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
            <p className="text-red-400 text-sm">{formatApiError(error)}</p>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label htmlFor="session-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Session name
            </label>
            <input
              id="session-name"
              type="text"
              placeholder="e.g. Push Day, Leg Day…"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleStart()}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <button
            onClick={handleStart}
            disabled={starting}
            className="w-full bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
          >
            {starting ? 'Starting…' : <><Plus size={16} /> Start Workout</>}
          </button>
        </div>
      </div>
    );
  }

  // ── Active ───────────────────────────────────────────────────────────────
  return (
    <div className="px-4 py-6 max-w-lg mx-auto pb-24">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold text-white">{sessionName || 'Workout'}</h1>
          <p className="text-red-400 text-sm font-mono mt-0.5">{formatElapsed(elapsed)}</p>
        </div>
        <button
          onClick={handleFinish}
          className="bg-red-500 hover:bg-red-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          Finish
        </button>
      </div>

      {!!error && (
        <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
          <p className="text-red-400 text-sm">{formatApiError(error)}</p>
        </div>
      )}

      <div className="space-y-3">
        {exercises.map((ex) => (
          <div key={ex.seId} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                  <Dumbbell size={13} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{ex.exercise.name}</p>
                  <p className="text-[11px] text-zinc-500 capitalize">
                    {ex.exercise.muscle_group} · {ex.exercise.equipment}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleRemoveExercise(ex.seId, ex.exercise.id)}
                aria-label="Remove exercise"
                className="p-1.5 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-400/10 transition-colors"
              >
                <X size={13} />
              </button>
            </div>

            {ex.sets.length > 0 && (
              <div className="flex items-center gap-2 mb-1 px-1">
                <span className="w-5 text-[10px] text-zinc-600">#</span>
                <span className="flex-1 text-[10px] text-zinc-600">kg</span>
                <span className="flex-1 text-[10px] text-zinc-600">reps</span>
                <span className="w-7" />
              </div>
            )}

            {ex.sets.map((s) => (
              <div key={s.id} className="flex items-center gap-2 mb-1 px-1">
                <span className="w-5 text-xs text-zinc-500 tabular-nums">{s.set_number}</span>
                <span className="flex-1 text-xs text-white tabular-nums">{s.weight_kg ?? '—'}</span>
                <span className="flex-1 text-xs text-white tabular-nums">{s.reps ?? '—'}</span>
                <button
                  onClick={() => handleDeleteSet(ex.seId, ex.exercise.id, s.id)}
                  aria-label="Delete set"
                  className="w-7 flex items-center justify-center text-zinc-700 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}

            <div className="flex items-center gap-2 mt-2.5 px-1">
              <span className="w-5 text-xs text-zinc-600 tabular-nums">{ex.sets.length + 1}</span>
              <input
                type="number"
                placeholder="kg"
                value={pendingSets[ex.seId]?.weight ?? ''}
                onChange={(e) =>
                  setPendingSets((prev) => ({
                    ...prev,
                    [ex.seId]: { weight: e.target.value, reps: prev[ex.seId]?.reps ?? '' },
                  }))
                }
                className="flex-1 min-w-0 bg-zinc-800 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 tabular-nums"
              />
              <input
                type="number"
                placeholder="reps"
                value={pendingSets[ex.seId]?.reps ?? ''}
                onChange={(e) =>
                  setPendingSets((prev) => ({
                    ...prev,
                    [ex.seId]: { reps: e.target.value, weight: prev[ex.seId]?.weight ?? '' },
                  }))
                }
                onKeyDown={(e) => e.key === 'Enter' && handleLogSet(ex.seId, ex.exercise.id)}
                className="flex-1 min-w-0 bg-zinc-800 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 tabular-nums"
              />
              <button
                onClick={() => handleLogSet(ex.seId, ex.exercise.id)}
                disabled={loggingSetId === ex.seId}
                aria-label="Log set"
                className="w-9 h-7 shrink-0 flex items-center justify-center rounded-md bg-red-500/15 text-red-500 hover:bg-red-500/25 disabled:opacity-40 transition-colors"
              >
                <Check size={13} />
              </button>
            </div>
          </div>
        ))}

        <button
          onClick={() => setPickerOpen(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-zinc-700 hover:border-red-500/50 hover:bg-red-500/5 text-zinc-500 hover:text-red-500 text-sm transition-colors"
        >
          <Plus size={14} />
          Add Exercise
        </button>
      </div>

      {/* Rest timer */}
      {restSecondsLeft !== null && (
        <div className="fixed bottom-16 lg:bottom-0 left-0 right-0 lg:left-60 z-40 flex justify-center px-4 pb-0 lg:pb-6 pointer-events-none">
          <div className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-2xl p-4 shadow-2xl pointer-events-auto animate-fade-slide-up">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-red-400" />
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Rest Timer</span>
              </div>
              <button
                onClick={() => setRestSecondsLeft(null)}
                className="text-xs text-zinc-500 hover:text-white transition-colors px-2 py-0.5 rounded"
              >
                Skip
              </button>
            </div>
            <div className="flex items-center justify-center gap-6 py-1">
              <button
                onClick={() => setRestSecondsLeft((s) => s !== null ? Math.max(5, s - 10) : null)}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white text-xs font-semibold transition-colors"
              >
                −10s
              </button>

              <div className="relative w-24 h-24 shrink-0">
                <svg width="96" height="96" className="-rotate-90">
                  <circle cx="48" cy="48" r={REST_R} fill="none" stroke="#27272a" strokeWidth="6" />
                  <circle
                    cx="48" cy="48" r={REST_R}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={REST_CIRC}
                    strokeDashoffset={REST_CIRC * (1 - restSecondsLeft / restTotal)}
                    style={{ transition: 'stroke-dashoffset 1s linear' }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-xl font-bold text-white tabular-nums font-mono">
                    {formatElapsed(restSecondsLeft)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setRestSecondsLeft((s) => s !== null ? s + 10 : null);
                  setRestTotal((t) => t + 10);
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white text-xs font-semibold transition-colors"
              >
                +10s
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exercise picker overlay */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950/95">
          <div className="flex items-center justify-between px-4 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-semibold text-white">Add Exercise</h2>
            <button
              onClick={() => { setPickerOpen(false); setExerciseSearch(''); }}
              aria-label="Close"
              className="p-1.5 rounded-md text-zinc-400 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="px-4 py-3 border-b border-zinc-800">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                autoFocus
                type="text"
                placeholder="Search exercises…"
                value={exerciseSearch}
                onChange={(e) => setExerciseSearch(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-8 pr-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-2">
            {pickerLoading ? (
              <p className="text-zinc-600 text-sm text-center py-8">Loading…</p>
            ) : filteredExercises.length === 0 ? (
              <p className="text-zinc-600 text-sm text-center py-8">No exercises found</p>
            ) : (
              filteredExercises.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => handleAddExercise(ex)}
                  disabled={addingExerciseId === ex.id}
                  className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-zinc-800 disabled:opacity-50 transition-colors group text-left"
                >
                  <div>
                    <p className="text-sm text-white group-hover:text-red-400 transition-colors">
                      {ex.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 capitalize mt-0.5">
                      {ex.muscle_group} · {ex.equipment}
                    </p>
                  </div>
                  <Plus size={14} className="text-zinc-600 group-hover:text-red-500 transition-colors shrink-0" />
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
