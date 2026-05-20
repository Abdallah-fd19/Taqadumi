import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Dumbbell, LayoutTemplate, Play, Trash2 } from 'lucide-react';
import { fetchTemplates, deleteTemplate } from '../../api/workouts';
import type { WorkoutTemplate } from '../../api/workouts';
import { useAuthStore } from '../../stores/authStore';
import { useToast } from '../../components/ui/Toast';
import { useConfirmDialog, ConfirmDialog } from '../../components/ui/ConfirmDialog';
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

const MUSCLE_DOT = {
  chest:     'bg-red-500',
  back:      'bg-purple-500',
  shoulders: 'bg-red-400',
  arms:      'bg-yellow-500',
  legs:      'bg-red-500',
  core:      'bg-red-500',
  cardio:    'bg-cyan-500',
};

export default function Templates() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { showToast } = useToast();
  const { dialog, openDialog, closeDialog } = useConfirmDialog();

  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    async function load() {
      try {
        setTemplates(await fetchTemplates(accessToken!));
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [accessToken]);

  function handleDelete(id: string, name: string) {
    openDialog('Delete template', `"${name}" will be permanently removed.`, async () => {
      if (!accessToken) return;
      setDeletingId(id);
      try {
        await deleteTemplate(accessToken, id);
        setTemplates((prev) => prev.filter((t) => t.id !== id));
        showToast('Template deleted');
      } catch (err) {
        setError(err);
      } finally {
        setDeletingId(null);
      }
    });
  }

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Templates</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Reusable workout plans</p>
        </div>
        <Link
          to="/workouts/templates/new"
          className="flex items-center gap-1.5 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={14} />
          New template
        </Link>
      </div>

      {/* Error */}
      {!!error && (
        <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
          <p className="text-red-400 text-sm">{formatApiError(error)}</p>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-12 text-center">
          <p className="text-zinc-500 text-sm">Loading templates…</p>
        </div>
      ) : templates.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center mx-auto mb-4">
            <LayoutTemplate size={22} className="text-zinc-600" />
          </div>
          <p className="text-zinc-400 font-medium">No templates yet</p>
          <p className="text-zinc-600 text-sm mt-1 mb-5">Build a template to quickly start a workout.</p>
          <Link
            to="/workouts/templates/new"
            className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={14} />
            Create your first template
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => {
            const exercises = t.template_exercises
              .slice()
              .sort((a, b) => a.order - b.order);

            return (
              <div
                key={t.id}
                className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                      <Dumbbell size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{t.name}</p>
                      {t.description && (
                        <p className="text-xs text-zinc-500 mt-0.5 truncate">{t.description}</p>
                      )}
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        {exercises.map((te) => (
                          <div key={te.id} className="flex items-center gap-1">
                            <div className={cn('w-1.5 h-1.5 rounded-full', MUSCLE_DOT[te.exercise.muscle_group] ?? 'bg-zinc-600')} />
                            <span className="text-[11px] text-zinc-500">{te.exercise.name}</span>
                          </div>
                        ))}
                        {exercises.length === 0 && (
                          <span className="text-[11px] text-zinc-700">No exercises</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleDelete(t.id, t.name)}
                      disabled={deletingId === t.id}
                      aria-label="Delete template"
                      className="p-1.5 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-400/10 disabled:opacity-40 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                    <Link
                      to={`/workouts/new?template=${t.id}`}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold transition-colors"
                    >
                      <Play size={11} />
                      Start
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog dialog={dialog} onClose={closeDialog} />
    </div>
  );
}
