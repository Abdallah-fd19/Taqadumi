import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Dumbbell, X, Search, LayoutTemplate } from 'lucide-react';
import {
  createTemplate,
  fetchExercises,
  addTemplateExercise,
  removeTemplateExercise,
  updateTemplateExercise,
} from '../../api/workouts';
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

interface TemplateExerciseEntry {
  exercise: Exercise;
  targetSets: string;
  targetReps: string;
}

export default function TemplateBuilder() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);

  const [phase, setPhase] = useState<'setup' | 'builder'>('setup');
  const [templateName, setTemplateName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const [templateId, setTemplateId] = useState<string | null>(null);
  const [entries, setEntries] = useState<TemplateExerciseEntry[]>([]);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [addingExerciseId, setAddingExerciseId] = useState<string | null>(null);
  const [removingExerciseId, setRemovingExerciseId] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken || phase !== 'builder') return;
    fetchExercises(accessToken).then(setAllExercises).catch(() => {});
  }, [accessToken, phase]);

  async function handleCreate() {
    if (!accessToken || !templateName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const tmpl = await createTemplate(accessToken, {
        name: templateName.trim(),
        description: description.trim() || undefined,
      });
      setTemplateId(tmpl.id);
      setPhase('builder');
    } catch (err) {
      setError(err);
    } finally {
      setCreating(false);
    }
  }

  async function handleAddExercise(exercise: Exercise) {
    if (!accessToken || !templateId) return;
    setAddingExerciseId(exercise.id);
    try {
      await addTemplateExercise(accessToken, templateId, {
        exercise_id: exercise.id,
        order: entries.length,
      });
      setEntries((prev) => [...prev, { exercise, targetSets: '', targetReps: '' }]);
      setPickerOpen(false);
      setExerciseSearch('');
    } catch (err) {
      setError(err);
    } finally {
      setAddingExerciseId(null);
    }
  }

  async function handleRemoveExercise(exerciseId: string) {
    if (!accessToken || !templateId) return;
    setRemovingExerciseId(exerciseId);
    try {
      await removeTemplateExercise(accessToken, templateId, exerciseId);
      setEntries((prev) => prev.filter((e) => e.exercise.id !== exerciseId));
    } catch (err) {
      setError(err);
    } finally {
      setRemovingExerciseId(null);
    }
  }

  async function handleTargetBlur(exerciseId: string, targetSets: string, targetReps: string) {
    if (!accessToken || !templateId) return;
    const sets = parseInt(targetSets);
    const reps = parseInt(targetReps);
    try {
      await updateTemplateExercise(accessToken, templateId, exerciseId, {
        target_sets: isNaN(sets) ? undefined : sets,
        target_reps: isNaN(reps) ? undefined : reps,
      });
    } catch { /* non-critical */ }
  }

  const addedExerciseIds = new Set(entries.map((e) => e.exercise.id));
  const filteredExercises = allExercises.filter(
    (e) =>
      !addedExerciseIds.has(e.id) &&
      e.name.toLowerCase().includes(exerciseSearch.toLowerCase()),
  );

  // ── Setup ─────────────────────────────────────────────────────────────────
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

        <h1 className="text-2xl font-bold text-white mb-1">New Template</h1>
        <p className="text-zinc-500 text-sm mb-8">Save a workout structure to reuse later.</p>

        {!!error && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
            <p className="text-red-400 text-sm">{formatApiError(error)}</p>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label htmlFor="template-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Template name
            </label>
            <input
              id="template-name"
              type="text"
              placeholder="e.g. Push Day, Upper Body…"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <div>
            <label htmlFor="template-desc" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Description <span className="text-zinc-600">(optional)</span>
            </label>
            <input
              id="template-desc"
              type="text"
              placeholder="e.g. Chest, shoulders, triceps"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <button
            onClick={handleCreate}
            disabled={creating || !templateName.trim()}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
          >
            {creating ? 'Creating…' : <><LayoutTemplate size={15} /> Create Template</>}
          </button>
        </div>
      </div>
    );
  }

  // ── Builder ───────────────────────────────────────────────────────────────
  return (
    <div className="px-4 py-6 max-w-lg mx-auto pb-24">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold text-white">{templateName}</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Add exercises and set targets</p>
        </div>
        <button
          onClick={() => navigate('/workouts')}
          className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          Done
        </button>
      </div>

      {!!error && (
        <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
          <p className="text-red-400 text-sm">{formatApiError(error)}</p>
        </div>
      )}

      <div className="space-y-3">
        {entries.map((entry) => (
          <div key={entry.exercise.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                  <Dumbbell size={13} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{entry.exercise.name}</p>
                  <p className="text-[11px] text-zinc-500 capitalize">
                    {entry.exercise.muscle_group} · {entry.exercise.equipment}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleRemoveExercise(entry.exercise.id)}
                disabled={removingExerciseId === entry.exercise.id}
                aria-label="Remove exercise"
                className="p-1.5 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-400/10 disabled:opacity-40 transition-colors"
              >
                <X size={13} />
              </button>
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-[10px] text-zinc-500 mb-1">Target sets</label>
                <input
                  type="number"
                  min={1}
                  placeholder="—"
                  value={entry.targetSets}
                  onChange={(e) =>
                    setEntries((prev) =>
                      prev.map((en) =>
                        en.exercise.id === entry.exercise.id
                          ? { ...en, targetSets: e.target.value }
                          : en,
                      ),
                    )
                  }
                  onBlur={() => handleTargetBlur(entry.exercise.id, entry.targetSets, entry.targetReps)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 tabular-nums"
                />
              </div>
              <div className="flex-1">
                <label className="block text-[10px] text-zinc-500 mb-1">Target reps</label>
                <input
                  type="number"
                  min={1}
                  placeholder="—"
                  value={entry.targetReps}
                  onChange={(e) =>
                    setEntries((prev) =>
                      prev.map((en) =>
                        en.exercise.id === entry.exercise.id
                          ? { ...en, targetReps: e.target.value }
                          : en,
                      ),
                    )
                  }
                  onBlur={() => handleTargetBlur(entry.exercise.id, entry.targetSets, entry.targetReps)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-md px-2 py-1.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 tabular-nums"
                />
              </div>
            </div>
          </div>
        ))}

        <button
          onClick={() => setPickerOpen(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-zinc-700 hover:border-orange-500/50 hover:bg-orange-500/5 text-zinc-500 hover:text-orange-500 text-sm transition-colors"
        >
          <Plus size={14} />
          Add Exercise
        </button>
      </div>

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
            {filteredExercises.length === 0 ? (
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
                    <p className="text-sm text-white group-hover:text-orange-400 transition-colors">
                      {ex.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 capitalize mt-0.5">
                      {ex.muscle_group} · {ex.equipment}
                    </p>
                  </div>
                  <Plus size={14} className="text-zinc-600 group-hover:text-orange-500 transition-colors shrink-0" />
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
