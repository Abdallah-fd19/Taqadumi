import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Plus, Dumbbell, X, Search,
  Check, LayoutTemplate, ChevronLeft, ChevronRight,
} from 'lucide-react';
import {
  createTemplate,
  fetchExercises,
  addTemplateExercise,
  removeTemplateExercise,

} from '../../api/workouts';
import type { Exercise } from '../../api/workouts';
import { useAuthStore } from '../../stores/authStore';
import { cn } from '../../lib/utils';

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

interface Entry {
  teId: string;
  exercise: Exercise;
}

const MUSCLE_GROUPS = ['all', 'chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'cardio'] as const;
const PICKER_PAGE_SIZE = 8;
type MuscleFilter = (typeof MUSCLE_GROUPS)[number];

const MUSCLE_DOT: Record<string, string> = {
  chest:     'bg-red-500',
  back:      'bg-purple-500',
  shoulders: 'bg-red-400',
  arms:      'bg-yellow-500',
  legs:      'bg-red-500',
  core:      'bg-red-500',
  cardio:    'bg-cyan-500',
};


export default function TemplateBuilder() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);
  const nameRef = useRef<HTMLInputElement>(null);

  const [templateName, setTemplateName] = useState('');
  const [description, setDescription] = useState('');
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [nameError, setNameError] = useState(false);

  const [entries, setEntries] = useState<Entry[]>([]);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeTab, setActiveTab] = useState<MuscleFilter>('all');
  const [pickerPage, setPickerPage] = useState(1);
  const [pickerCount, setPickerCount] = useState(0);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [isAdding, setIsAdding] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(exerciseSearch), 1000);
    return () => clearTimeout(t);
  }, [exerciseSearch]);

  useEffect(() => {
    setPickerPage(1);
  }, [debouncedSearch, activeTab]);

  useEffect(() => {
    if (!accessToken) return;
    setPickerLoading(true);
    (async () => {
      try {
        const res = await fetchExercises(accessToken, {
          search: debouncedSearch || undefined,
          muscle_group: activeTab !== 'all' ? activeTab : undefined,
          page: pickerPage,
        });
        setAllExercises(res.results);
        setPickerCount(res.count);
      } catch {} finally {
        setPickerLoading(false);
      }
    })();
  }, [accessToken, debouncedSearch, activeTab, pickerPage]);

  function addPending(id: string) {
    setPendingIds((prev) => new Set(prev).add(id));
  }
  function removePending(id: string) {
    setPendingIds((prev) => { const s = new Set(prev); s.delete(id); return s; });
  }

  async function ensureTemplate(): Promise<string | null> {
    if (templateId) return templateId;
    if (!templateName.trim()) {
      setNameError(true);
      nameRef.current?.focus();
      return null;
    }
    setSaving(true);
    try {
      const tmpl = await createTemplate(accessToken!, {
        name: templateName.trim(),
        description: description.trim() || undefined,
      });
      setTemplateId(tmpl.id);
      return tmpl.id;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleAddExercise(exercise: Exercise) {
    if (!accessToken || isAdding) return;
    const tid = await ensureTemplate();
    if (!tid) return;
    setIsAdding(true);
    addPending(exercise.id);
    try {
      const te = await addTemplateExercise(accessToken, tid, { exercise_id: exercise.id });
      setEntries((prev) => [...prev, { teId: te.id, exercise: te.exercise }]);
      setPickerOpen(false);
      setExerciseSearch('');
    } catch (err) {
      setError(err);
    } finally {
      removePending(exercise.id);
      setIsAdding(false);
    }
  }

  async function handleRemove(teId: string, exerciseId: string) {
    if (!accessToken || !templateId) return;
    addPending(teId);
    try {
      await removeTemplateExercise(accessToken, templateId, exerciseId);
      setEntries((prev) => prev.filter((e) => e.teId !== teId));
    } catch (err) {
      setError(err);
    } finally {
      removePending(teId);
    }
  }

  async function handleSave() {
    if (templateId) { navigate('/workouts'); return; }
    const tid = await ensureTemplate();
    if (tid) navigate('/workouts');
  }

  const addedIds = new Set(entries.map((e) => e.exercise.id));
  const totalPages = Math.ceil(pickerCount / PICKER_PAGE_SIZE);

  function paginationBar() {
    if (totalPages <= 1) return null;

    const pages: (number | '...')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (pickerPage > 3) pages.push('...');
      for (let i = Math.max(2, pickerPage - 1); i <= Math.min(totalPages - 1, pickerPage + 1); i++) pages.push(i);
      if (pickerPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }

    return (
      <div className="flex items-center justify-center gap-0.5 px-4 py-2 border-t border-zinc-800 shrink-0">
        <button
          onClick={() => setPickerPage((p) => p - 1)}
          disabled={pickerPage === 1}
          className="p-1 rounded text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-default transition-colors"
        >
          <ChevronLeft size={13} />
        </button>
        {pages.map((p, i) =>
          p === '...' ? (
            <span key={`el-${i}`} className="text-zinc-600 text-xs px-1">…</span>
          ) : (
            <button
              key={p}
              onClick={() => setPickerPage(p as number)}
              className={cn(
                'w-6 h-6 rounded text-xs font-medium transition-colors',
                pickerPage === p
                  ? 'bg-red-500 text-white'
                  : 'text-zinc-500 hover:text-white hover:bg-zinc-800',
              )}
            >
              {p}
            </button>
          )
        )}
        <button
          onClick={() => setPickerPage((p) => p + 1)}
          disabled={pickerPage === totalPages}
          className="p-1 rounded text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-default transition-colors"
        >
          <ChevronRight size={13} />
        </button>
      </div>
    );
  }

  // Shared browser JSX — rendered as a plain function (no hooks) to avoid re-mount
  function browserContent() {
    return (
      <>
        {/* Search */}
        <div className="px-4 py-3 border-b border-zinc-800 shrink-0">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              placeholder="Search exercises…"
              value={exerciseSearch}
              onChange={(e) => setExerciseSearch(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-8 pr-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
            />
          </div>
        </div>

        {/* Muscle tabs */}
        <div className="flex gap-1.5 px-4 py-2.5 border-b border-zinc-800 overflow-x-auto [scrollbar-width:none] shrink-0">
          {MUSCLE_GROUPS.map((g) => (
            <button
              key={g}
              onClick={() => setActiveTab(g)}
              className={cn(
                'shrink-0 px-3 py-1 rounded-full text-xs font-medium border transition-colors capitalize',
                activeTab === g
                  ? 'bg-zinc-700 text-white border-zinc-600'
                  : 'border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700',
              )}
            >
              {g}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto py-1.5 scrollbar-red">
          {pickerLoading ? (
            <p className="text-zinc-600 text-sm text-center py-10">Loading…</p>
          ) : allExercises.length === 0 ? (
            <p className="text-zinc-600 text-sm text-center py-10">No exercises found</p>
          ) : (
            allExercises.map((ex) => {
              const added = addedIds.has(ex.id);
              const pending = pendingIds.has(ex.id);
              return (
                <button
                  key={ex.id}
                  onClick={() => !added && !pending && !isAdding && handleAddExercise(ex)}
                  disabled={added || pending || isAdding}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors group',
                    added || pending
                      ? 'opacity-40 cursor-default'
                      : 'hover:bg-zinc-800/60 cursor-pointer',
                  )}
                >
                  <div className={cn('w-1.5 h-5 rounded-full shrink-0', MUSCLE_DOT[ex.muscle_group] ?? 'bg-zinc-600')} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{ex.name}</p>
                    <p className="text-[11px] text-zinc-500 capitalize">{ex.equipment}</p>
                  </div>
                  {added ? (
                    <Check size={13} className="text-red-500 shrink-0" />
                  ) : (
                    <Plus size={13} className={cn('shrink-0 text-zinc-600', !pending && 'group-hover:text-red-500 transition-colors')} />
                  )}
                </button>
              );
            })
          )}
        </div>

        {paginationBar()}
      </>
    );
  }

  return (
    <div className="h-dvh flex flex-col bg-zinc-950 overflow-hidden">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="shrink-0 border-b border-zinc-800 px-4 lg:px-6 py-4 flex items-center gap-3 lg:gap-4">
        <button
          onClick={() => navigate('/workouts')}
          aria-label="Back"
          className="flex items-center gap-1 text-zinc-500 hover:text-white text-sm transition-colors shrink-0"
        >
          <ArrowLeft size={15} />
          <span className="hidden sm:inline">Back</span>
        </button>

        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <input
            ref={nameRef}
            type="text"
            placeholder={nameError ? 'Name required…' : 'Template name…'}
            value={templateName}
            onChange={(e) => { setTemplateName(e.target.value); setNameError(false); }}
            className={cn(
              'w-full bg-transparent font-bold text-white focus:outline-none text-base lg:text-lg leading-tight',
              nameError ? 'placeholder-red-500' : 'placeholder-zinc-600',
            )}
          />
          <input
            type="text"
            placeholder="Add a description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-transparent text-sm text-zinc-500 placeholder-zinc-700 focus:outline-none"
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="shrink-0 flex items-center gap-1.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          <LayoutTemplate size={14} />
          {saving ? 'Saving…' : 'Save'}
        </button>
      </header>

      {/* ── Error banner ─────────────────────────────────────────────────── */}
      {!!error && (
        <div className="shrink-0 mx-4 lg:mx-6 mt-3 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-between gap-2">
          <p className="text-red-400 text-sm">{formatApiError(error)}</p>
          <button
            onClick={() => setError(null)}
            aria-label="Dismiss"
            className="text-red-400 hover:text-red-300 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── Body ─────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* Left panel: template exercise list */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-4 lg:px-6 py-3 border-b border-zinc-800 shrink-0 flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
              Exercises
              {entries.length > 0 && (
                <span className="ml-1.5 text-zinc-600 normal-case font-normal">({entries.length})</span>
              )}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto px-4 lg:px-6 py-4 scrollbar-red">
            {entries.length === 0 ? (
              <div className="h-full min-h-48 flex flex-col items-center justify-center text-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center text-zinc-600">
                  <Dumbbell size={22} />
                </div>
                <p className="text-sm text-zinc-500">No exercises added yet</p>
                <p className="text-xs text-zinc-700 hidden lg:block">Browse the library on the right →</p>
              </div>
            ) : (
              <div className="space-y-2">
                {entries.map((entry) => (
                  <div
                    key={entry.teId}
                    className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-3 hover:border-zinc-700 transition-colors"
                  >
                    <div className={cn('w-1 h-7 rounded-full shrink-0', MUSCLE_DOT[entry.exercise.muscle_group] ?? 'bg-zinc-600')} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{entry.exercise.name}</p>
                      <p className="text-[11px] text-zinc-500 capitalize">
                        {entry.exercise.muscle_group} · {entry.exercise.equipment}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemove(entry.teId, entry.exercise.id)}
                      disabled={pendingIds.has(entry.teId)}
                      aria-label="Remove exercise"
                      className="p-1 rounded-md text-zinc-700 hover:text-red-400 hover:bg-red-400/10 disabled:opacity-40 transition-colors"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mobile: Add exercise */}
          <div className="lg:hidden px-4 py-4 border-t border-zinc-800 shrink-0">
            <button
              onClick={() => setPickerOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-zinc-700 hover:border-red-500/50 hover:bg-red-500/5 text-zinc-500 hover:text-red-500 text-sm transition-colors"
            >
              <Plus size={14} />
              Add Exercise
            </button>
          </div>
        </div>

        {/* Right panel: exercise library (desktop only, always visible) */}
        <div className="hidden lg:flex w-80 xl:w-96 flex-col border-l border-zinc-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 shrink-0 flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Exercise Library</p>
            <span className="text-xs text-zinc-700">{pickerCount} found</span>
          </div>
          {browserContent()}
        </div>

      </div>

      {/* ── Mobile bottom sheet ───────────────────────────────────────────── */}
      {pickerOpen && (
        <div className="fixed inset-0 z-60 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => { setPickerOpen(false); setExerciseSearch(''); }}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-zinc-950 border-t border-zinc-800 rounded-t-2xl flex flex-col max-h-[85dvh]">
            {/* Sheet drag handle */}
            <div className="w-10 h-1 bg-zinc-700 rounded-full mx-auto mt-3 mb-1 shrink-0" />
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 shrink-0">
              <h2 className="text-sm font-semibold text-white">Add Exercise</h2>
              <button
                onClick={() => { setPickerOpen(false); setExerciseSearch(''); }}
                aria-label="Close"
                className="p-1.5 rounded-md text-zinc-400 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            {browserContent()}
          </div>
        </div>
      )}
    </div>
  );
}
