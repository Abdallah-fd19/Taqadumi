import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Clock, Dumbbell, TrendingUp, Trash2, ChevronRight } from 'lucide-react';
import { fetchSession, deleteSession } from '../../api/workouts';
import type { WorkoutSessionDetail } from '../../api/workouts';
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

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function durationMin(startedAt: string, endedAt: string | null): string {
  if (!endedAt) return 'In progress';
  const mins = Math.round(
    (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 60000,
  );
  return `${mins} min`;
}

const SET_TYPE_LABEL: Record<string, string> = {
  normal: 'Working',
  warmup: 'Warm-up',
  drop: 'Drop',
  failure: 'Failure',
};

export default function WorkoutDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);

  const [session, setSession] = useState<WorkoutSessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!accessToken || !id) return;
    (async () => {
      try {
        setSession(await fetchSession(accessToken, id));
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [accessToken, id]);

  async function handleDelete() {
    if (!accessToken || !id) return;
    setDeleting(true);
    try {
      await deleteSession(accessToken, id);
      navigate('/workouts');
    } catch (err) {
      setError(err);
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="px-4 py-6 max-w-2xl mx-auto">
        <p className="text-zinc-500 text-sm">Loading…</p>
      </div>
    );
  }

  if (!!error || !session) {
    return (
      <div className="px-4 py-6 max-w-2xl mx-auto">
        <Link to="/workouts" className="flex items-center gap-1.5 text-zinc-500 hover:text-white text-sm mb-6 transition-colors">
          <ArrowLeft size={15} /> Back
        </Link>
        <p className="text-red-400 text-sm">{formatApiError(error ?? 'Session not found')}</p>
      </div>
    );
  }

  const totalVolume = session.total_volume_kg;

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      {/* Back */}
      <Link
        to="/workouts"
        className="flex items-center gap-1.5 text-zinc-500 hover:text-white text-sm mb-6 transition-colors"
      >
        <ArrowLeft size={15} />
        Back
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">{session.name}</h1>
          <p className="text-zinc-500 text-sm mt-0.5">{formatDate(session.started_at)}</p>
        </div>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 text-zinc-500 hover:text-red-400 hover:border-red-400/30 disabled:opacity-40 text-xs transition-colors shrink-0"
        >
          <Trash2 size={13} />
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { icon: Clock,      label: 'Duration', value: durationMin(session.started_at, session.ended_at) },
          { icon: Dumbbell,   label: 'Sets',     value: `${session.total_sets}` },
          { icon: TrendingUp, label: 'Volume',   value: totalVolume >= 1000 ? `${(totalVolume / 1000).toFixed(1)}k kg` : `${totalVolume} kg` },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Icon size={12} className="text-zinc-500" />
              <span className="text-[11px] text-zinc-500">{label}</span>
            </div>
            <p className="text-lg font-bold text-white tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {/* Notes */}
      {session.notes && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 mb-6">
          <p className="text-xs text-zinc-500 mb-1">Notes</p>
          <p className="text-sm text-zinc-300">{session.notes}</p>
        </div>
      )}

      {/* Exercises */}
      {session.session_exercises.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-12 text-center">
          <Dumbbell size={28} className="text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-500 text-sm">No exercises logged.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {session.session_exercises.map((se) => {
            const completedSets = se.sets.filter((s) => s.is_completed);
            const exerciseVolume = se.sets.reduce((sum, s) => {
              if (s.weight_kg && s.reps) return sum + parseFloat(s.weight_kg) * s.reps;
              return sum;
            }, 0);

            return (
              <div key={se.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                {/* Exercise header */}
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                    <Dumbbell size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white">{se.exercise.name}</p>
                    <p className="text-[11px] text-zinc-500 capitalize">
                      {se.exercise.muscle_group} · {se.exercise.equipment}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-zinc-400 tabular-nums">{completedSets.length} sets</p>
                    {exerciseVolume > 0 && (
                      <p className="text-[11px] text-zinc-600 tabular-nums">{exerciseVolume.toLocaleString()} kg</p>
                    )}
                  </div>
                </div>

                {/* Sets table */}
                {se.sets.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 px-1 mb-1">
                      <span className="w-5 text-[10px] text-zinc-600">#</span>
                      <span className="w-16 text-[10px] text-zinc-600">Type</span>
                      <span className="flex-1 text-[10px] text-zinc-600">kg</span>
                      <span className="flex-1 text-[10px] text-zinc-600">Reps</span>
                      <span className="w-12 text-[10px] text-zinc-600 text-right">RIR</span>
                    </div>
                    {se.sets.map((s) => (
                      <div
                        key={s.id}
                        className={`flex items-center gap-2 px-1 py-0.5 rounded ${s.is_completed ? '' : 'opacity-40'}`}
                      >
                        <span className="w-5 text-xs text-zinc-500 tabular-nums">{s.set_number}</span>
                        <span className="w-16 text-xs text-zinc-500">{SET_TYPE_LABEL[s.set_type] ?? s.set_type}</span>
                        <span className="flex-1 text-xs text-white tabular-nums">{s.weight_kg ?? '—'}</span>
                        <span className="flex-1 text-xs text-white tabular-nums">{s.reps ?? '—'}</span>
                        <span className="w-12 text-xs text-zinc-500 tabular-nums text-right">{s.rir ?? '—'}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Log again CTA */}
      <Link
        to="/workouts/new"
        className="mt-4 flex items-center justify-between w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors group"
      >
        <span className="text-sm text-zinc-400 group-hover:text-white transition-colors">Log this workout again</span>
        <ChevronRight size={14} className="text-zinc-600 group-hover:text-zinc-400 transition-colors" />
      </Link>
    </div>
  );
}
