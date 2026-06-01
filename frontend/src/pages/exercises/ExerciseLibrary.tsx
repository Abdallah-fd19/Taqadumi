import { useState, useEffect, useRef } from 'react';
import { Plus, Search, Dumbbell, Pencil, Trash2, X, Check, AlertTriangle, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchExercises, createExercise, updateExercise, deleteExercise } from '../../api/workouts';
import type { Exercise } from '../../api/workouts';
import { useAuthStore } from '../../stores/authStore';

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

const MUSCLE_GROUPS = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'cardio'] as const;
const EQUIPMENT_OPTIONS = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'other'] as const;

const MUSCLE_DOT: Record<Exercise['muscle_group'], string> = {
  chest:     'bg-red-400',
  back:      'bg-emerald-400',
  legs:      'bg-violet-400',
  shoulders: 'bg-red-400',
  arms:      'bg-yellow-400',
  core:      'bg-red-400',
  cardio:    'bg-cyan-400',
};

const MUSCLE_LABEL: Record<Exercise['muscle_group'], string> = {
  chest:     'text-red-400',
  back:      'text-emerald-400',
  legs:      'text-violet-400',
  shoulders: 'text-red-400',
  arms:      'text-yellow-400',
  core:      'text-red-400',
  cardio:    'text-cyan-400',
};

interface FormState {
  name: string;
  muscle_group: Exercise['muscle_group'];
  equipment: Exercise['equipment'];
  description: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  muscle_group: 'chest',
  equipment: 'barbell',
  description: '',
};

export default function ExerciseLibrary() {
  const accessToken = useAuthStore((s) => s.accessToken);

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<Exercise['muscle_group'] | 'all'>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  const [newId, setNewId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const confirmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 700);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, muscleFilter]);

  useEffect(() => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const res = await fetchExercises(accessToken, {
          search: debouncedSearch || undefined,
          muscle_group: muscleFilter !== 'all' ? muscleFilter : undefined,
          page,
        });
        setExercises(res.results);
        setTotal(res.count);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [accessToken, debouncedSearch, muscleFilter, page]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(ex: Exercise) {
    setEditingId(ex.id);
    setForm({
      name: ex.name,
      muscle_group: ex.muscle_group,
      equipment: ex.equipment,
      description: ex.description ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  }

  async function handleSubmit() {
    if (!accessToken || !form.name.trim()) return;
    setSubmitting(true);
    setFormError(null);
    try {
      if (editingId) {
        const updated = await updateExercise(accessToken, editingId, {
          name: form.name.trim(),
          muscle_group: form.muscle_group,
          equipment: form.equipment,
          description: form.description.trim() || undefined,
        });
        setExercises((prev) => prev.map((e) => (e.id === editingId ? updated : e)));
      } else {
        const created = await createExercise(accessToken, {
          name: form.name.trim(),
          muscle_group: form.muscle_group,
          equipment: form.equipment,
          description: form.description.trim() || undefined,
        });
        setExercises((prev) => [created, ...prev]);
        setNewId(created.id);
        setTimeout(() => setNewId(null), 1500);
      }
      closeForm();
    } catch (err) {
      setFormError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function requestDelete(id: string) {
    if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    setConfirmDeleteId(id);
    confirmTimerRef.current = setTimeout(() => setConfirmDeleteId(null), 2500);
  }

  async function handleDelete(id: string) {
    if (!accessToken) return;
    if (confirmTimerRef.current) clearTimeout(confirmTimerRef.current);
    setConfirmDeleteId(null);
    setDeletingId(id);
    try {
      await deleteExercise(accessToken, id);
      setExercises((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      setError(err);
    } finally {
      setDeletingId(null);
    }
  }


  const formInner = (
    <>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-sm font-semibold text-white">
          {editingId ? 'Edit Exercise' : 'New Exercise'}
        </h2>
        <button
          onClick={closeForm}
          aria-label="Close form"
          className="p-1.5 rounded-md text-zinc-500 hover:text-white transition-colors"
        >
          <X size={15} />
        </button>
      </div>

      {!!formError && (
        <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
          <p className="text-red-400 text-sm">{formatApiError(formError)}</p>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Name</label>
          <input
            type="text"
            placeholder="e.g. Bench Press"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Muscle group</label>
          <div className="flex flex-wrap gap-1.5">
            {MUSCLE_GROUPS.map((g) => (
              <button
                key={g}
                onClick={() => setForm((f) => ({ ...f, muscle_group: g }))}
                className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize transition-colors ${
                  form.muscle_group === g
                    ? 'bg-red-500 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Equipment</label>
          <div className="flex flex-wrap gap-1.5">
            {EQUIPMENT_OPTIONS.map((eq) => (
              <button
                key={eq}
                onClick={() => setForm((f) => ({ ...f, equipment: eq }))}
                className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize transition-colors ${
                  form.equipment === eq
                    ? 'bg-red-500 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {eq}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Description <span className="text-zinc-600">(optional)</span>
          </label>
          <textarea
            placeholder="Notes about form, cues…"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 resize-none"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting || !form.name.trim()}
          className="w-full flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
        >
          <Check size={15} />
          {submitting ? 'Saving…' : editingId ? 'Save Changes' : 'Create Exercise'}
        </button>
      </div>
    </>
  );

  return (
    <div className="px-4 py-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Exercises</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Browse and manage your exercise library</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={16} />
          New
        </button>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* ── Left: list ── */}
        <div>
          {/* Search + muscle filter */}
          <div className="flex flex-col gap-2 mb-4">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search exercises…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-8 pr-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
              />
            </div>
            <div className="flex gap-1 flex-wrap">
              {(['all', ...MUSCLE_GROUPS] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => setMuscleFilter(g)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors capitalize ${
                    muscleFilter === g
                      ? 'bg-red-500 text-white'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {!!error && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start justify-between gap-2">
              <p className="text-red-400 text-sm">{formatApiError(error)}</p>
              <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300 shrink-0 transition-colors">
                <X size={14} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-12 text-center">
              <p className="text-zinc-500 text-sm">Loading exercises…</p>
            </div>
          ) : exercises.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-12 text-center">
              <Dumbbell size={32} className="text-zinc-700 mx-auto mb-3" />
              <p className="text-zinc-400 font-medium">No exercises found</p>
              <p className="text-zinc-600 text-sm mt-1">Try a different filter or create a new one.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {exercises.map((ex: Exercise, i: number) => (
                <div
                  key={ex.id}
                  style={{ animationDelay: `${i * 40}ms` }}
                  className={`animate-fade-slide-up border rounded-xl px-4 py-3 hover:-translate-y-0.5 transition-transform ${
                    newId === ex.id
                      ? 'animate-highlight bg-zinc-900 border-zinc-800'
                      : 'bg-zinc-900 border-zinc-800'
                  }`}
                >
                  {/* Top row */}
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                      <Dumbbell size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white">{ex.name}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${MUSCLE_DOT[ex.muscle_group]}`} />
                        <span className={`text-[11px] font-medium capitalize ${MUSCLE_LABEL[ex.muscle_group]}`}>
                          {ex.muscle_group}
                        </span>
                        <span className="text-[11px] text-zinc-600">·</span>
                        <span className="text-[11px] text-zinc-600 capitalize">{ex.equipment}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {ex.description && (
                        <button
                          onClick={() => setExpandedId(expandedId === ex.id ? null : ex.id)}
                          aria-label="Toggle description"
                          className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800 transition-colors"
                        >
                          <ChevronDown
                            size={13}
                            className={`transition-transform duration-200 ${expandedId === ex.id ? 'rotate-180' : ''}`}
                          />
                        </button>
                      )}
                      {ex.is_custom && (
                        <>
                          <button
                            onClick={() => openEdit(ex)}
                            aria-label="Edit exercise"
                            className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800 transition-colors"
                          >
                            <Pencil size={13} />
                          </button>
                          {confirmDeleteId === ex.id ? (
                            <button
                              onClick={() => handleDelete(ex.id)}
                              disabled={deletingId === ex.id}
                              aria-label="Confirm delete"
                              className="animate-pop-in flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-red-400 bg-red-400/10 hover:bg-red-400/20 disabled:opacity-40 transition-colors"
                            >
                              <AlertTriangle size={11} />
                              Sure?
                            </button>
                          ) : (
                            <button
                              onClick={() => requestDelete(ex.id)}
                              disabled={deletingId === ex.id}
                              aria-label="Delete exercise"
                              className="p-1.5 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-400/10 disabled:opacity-40 transition-colors"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  {/* Expandable description */}
                  {expandedId === ex.id && ex.description && (
                    <p className="animate-fade-slide-up mt-2.5 pt-2.5 border-t border-zinc-800 text-xs text-zinc-400 leading-relaxed">
                      {ex.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {!loading && total > 0 && (() => {
            const totalPages = Math.ceil(total / 8);
            if (totalPages <= 1) return null;
            const pages: (number | '...')[] = [];
            if (totalPages <= 7) {
              for (let i = 1; i <= totalPages; i++) pages.push(i);
            } else {
              pages.push(1);
              if (page > 3) pages.push('...');
              for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
              if (page < totalPages - 2) pages.push('...');
              pages.push(totalPages);
            }
            return (
              <div className="flex items-center justify-center gap-0.5 mt-4">
                <button
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-default transition-colors"
                >
                  <ChevronLeft size={14} />
                </button>
                {pages.map((p, i) =>
                  p === '...' ? (
                    <span key={`el-${i}`} className="text-zinc-600 text-xs px-1">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p as number)}
                      className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                        page === p
                          ? 'bg-red-500 text-white'
                          : 'text-zinc-500 hover:text-white hover:bg-zinc-800'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page === Math.ceil(total / 8)}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-default transition-colors"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            );
          })()}
        </div>

        {/* ── Right: form (desktop only) ── */}
        {formOpen && (
          <div className="hidden lg:block animate-slide-in-right bg-zinc-900 border border-zinc-800 rounded-xl p-5 sticky top-6">
            {formInner}
          </div>
        )}
      </div>

      {/* ── Mobile bottom sheet ── */}
      {formOpen && (
        <div className="fixed inset-0 z-60 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={closeForm} />
          <div className="absolute bottom-0 left-0 right-0 bg-zinc-950 border-t border-zinc-800 rounded-t-2xl flex flex-col max-h-[90dvh]">
            <div className="w-10 h-1 bg-zinc-700 rounded-full mx-auto mt-3 mb-1 shrink-0" />
            <div className="overflow-y-auto px-5 pb-8 pt-2">
              {formInner}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
