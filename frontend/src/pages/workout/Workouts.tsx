import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Dumbbell, Clock, ChevronRight, TrendingUp, Flame, Search, Trash2, LayoutTemplate } from 'lucide-react';
import { fetchSessions, deleteSession, fetchTemplates, deleteTemplate } from '../../api/workouts';
import type { WorkoutSession, WorkoutTemplate, Exercise } from '../../api/workouts';
import { useAuthStore } from '../../stores/authStore';
import { useToast } from '../../components/ui/Toast';
import { useConfirmDialog, ConfirmDialog } from '../../components/ui/ConfirmDialog';

function formatApiError(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as Record<string, unknown>;
    if ('detail' in e) return String(e.detail);
    return Object.entries(e)
      .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
      .join(' | ');
  }
  return String(err);
}

function durationMin(startedAt: string, endedAt: string | null): string {
  if (!endedAt) return 'In progress';
  const mins = Math.round(
    (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 60000,
  );
  return `${mins} min`;
}

function calcStreak(sessions: WorkoutSession[]): number {
  const dates = new Set(sessions.map((w) => w.started_at.slice(0, 10)));
  const d = new Date();
  if (!dates.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (dates.has(d.toISOString().slice(0, 10))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function calcBestStreak(sessions: WorkoutSession[]): number {
  const dates = [...new Set(sessions.map((w) => w.started_at.slice(0, 10)))].sort();
  if (dates.length === 0) return 0;
  let best = 1, current = 1;
  for (let i = 1; i < dates.length; i++) {
    const diff = (new Date(dates[i]).getTime() - new Date(dates[i - 1]).getTime()) / 86400000;
    current = diff === 1 ? current + 1 : 1;
    if (current > best) best = current;
  }
  return best;
}

function formatTimestamp(isoString: string): string {
  return new Date(isoString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}


const MUSCLE_COLORS: Record<Exercise['muscle_group'], string> = {
  chest:     'bg-blue-500',
  back:      'bg-emerald-500',
  legs:      'bg-violet-500',
  shoulders: 'bg-orange-500',
  arms:      'bg-yellow-500',
  core:      'bg-red-500',
  cardio:    'bg-cyan-500',
};


const FILTERS = ['All', 'This week', 'This month'] as const;
type Filter = (typeof FILTERS)[number];

export default function Workout() {
  const [filter, setFilter] = useState<Filter>('All');
  const [search, setSearch] = useState('');
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { dialog, openDialog, closeDialog } = useConfirmDialog();
  const { showToast } = useToast();

  const accessToken = useAuthStore((s) => s.accessToken);

 
  useEffect(() => {
    if (!accessToken) return;
    (async () => {
      try {
        const [sessions, tmpl] = await Promise.all([
          fetchSessions(accessToken),
          fetchTemplates(accessToken),
        ]);
        setWorkouts(sessions);
        setTemplates(tmpl);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [accessToken]);

  function handleDelete(e: React.MouseEvent, sessionId: string) {
    e.preventDefault();
    openDialog('Delete workout', 'This workout and all its sets will be permanently removed.', async () => {
      if (!accessToken) return;
      setDeletingId(sessionId);
      try {
        await deleteSession(accessToken, sessionId);
        setWorkouts((prev) => prev.filter((w) => w.id !== sessionId));
        showToast('Workout deleted');
      } catch (err) {
        setError(err);
      } finally {
        setDeletingId(null);
      }
    });
  }

  function handleDeleteTemplate(templateId: string) {
    openDialog('Delete template', 'This template will be permanently removed.', async () => {
      if (!accessToken) return;
      setDeletingId(templateId);
      try {
        await deleteTemplate(accessToken, templateId);
        setTemplates((prev) => prev.filter((t) => t.id !== templateId));
        showToast('Template deleted');
      } catch (err) {
        setError(err);
      } finally {
        setDeletingId(null);
      }
    });
  }

  const filtered = workouts.filter((w: WorkoutSession) => {
    if (search && !w.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'This week') {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 7);
      return new Date(w.started_at) >= cutoff;
    }
    if (filter === 'This month') {
      const now = new Date();
      const d = new Date(w.started_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  });

  // Stats row
  const now = new Date();
  const monthSessions = workouts.filter((w)=>{
    const wTime = new Date(w.started_at)
    return wTime.getMonth() === now.getMonth() && wTime.getFullYear() === now.getFullYear()
  });
  const currentStreak = calcStreak(workouts);
  const bestStreak = calcBestStreak(workouts);
  const monthVolume = monthSessions.reduce((s, w) => s + w.total_volume_kg, 0);
  const monthVolumeLabel = monthVolume >= 1000
    ? `${(monthVolume / 1000).toFixed(1)}k kg`
    : `${Math.round(monthVolume)} kg`;

  return (
    <div className="px-4 py-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Workouts</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Your training history</p>
        </div>
        <Link
          to="/workouts/new"
          className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={16} />
          New
        </Link>
      </div>

      <div className="grid lg:grid-cols-[1fr_272px] gap-6 items-start">
        {/* ── Left column ── */}
        <div>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { icon: Dumbbell,    label: 'Total',  value: String(monthSessions.length), sub: 'this month',            accent: true  },
              { icon: Flame,       label: 'Streak', value: `${currentStreak}d`,          sub: `best: ${bestStreak}d`,  accent: true  },
              { icon: TrendingUp,  label: 'Volume', value: monthVolumeLabel,              sub: 'this month',            accent: false },
            ].map(({ icon: Icon, label, value, sub, accent }) => (
              <div key={label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex items-start gap-2.5">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${accent ? 'bg-orange-500/15 text-orange-500' : 'bg-zinc-800 text-zinc-400'}`}>
                  <Icon size={16} />
                </div>
                <div>
                  <p className="text-xs text-zinc-500">{label}</p>
                  <p className="text-lg font-bold text-white leading-tight">{value}</p>
                  <p className="text-[10px] text-zinc-600">{sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Search + filter */}
          <div className="flex flex-col sm:flex-row gap-2 mb-4">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search workouts…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-8 pr-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
              />
            </div>
            <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    filter === f ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Workout list */}
          {loading ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-12 text-center">
              <p className="text-zinc-500 text-sm">Loading workouts…</p>
            </div>
          ) : error ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-12 text-center">
              <p className="text-red-400 text-sm">{formatApiError(error)}</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-12 text-center">
              <Dumbbell size={32} className="text-zinc-700 mx-auto mb-3" />
              <p className="text-zinc-400 font-medium">No workouts found</p>
              <p className="text-zinc-600 text-sm mt-1">Try a different filter or log a new session.</p>
            </div>
          ) : (
            <div key={`${filter}-${search}`} className="space-y-2">
              {filtered.map((w, i) => (
                <Link
                  key={w.id}
                  to={`/workouts/${w.id}`}
                  className="block bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 transition-colors group animate-fade-slide-up"
                  style={{ animationDelay: `${i * 55}ms` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                        <Dumbbell size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white group-hover:text-orange-400 transition-colors">
                          {w.name}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">{formatTimestamp(w.started_at)}</p>
                        <p className="text-xs text-zinc-600 mt-1 truncate">
                          {w.session_exercises.map((se) => se.exercise.name).join(' · ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={(e) => handleDelete(e, w.id)}
                        disabled={deletingId === w.id}
                        className="p-1.5 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-40"
                      >
                        <Trash2 size={13} />
                      </button>
                      <ChevronRight size={14} className="text-zinc-700 group-hover:text-zinc-400 transition-colors mt-0.5" />
                    </div>
                  </div>

                  <div className="flex gap-4 mt-3 pt-3 border-t border-zinc-800">
                    {[
                      { icon: Clock,      value: durationMin(w.started_at, w.ended_at) },
                      { icon: Dumbbell,   value: `${w.total_sets} sets` },
                      { icon: TrendingUp, value: `${w.total_volume_kg.toLocaleString()} kg` },
                    ].map(({ icon: Icon, value }) => (
                      <div key={value} className="flex items-center gap-1.5 text-xs text-zinc-500">
                        <Icon size={12} />
                        {value}
                      </div>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Start new workout CTA */}
          <Link
            to="/workouts/new"
            className="mt-4 flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-dashed border-zinc-700 hover:border-orange-500/50 hover:bg-orange-500/5 text-zinc-500 hover:text-orange-500 text-sm transition-colors"
          >
            <Plus size={14} />
            Start a new workout
          </Link>
        </div>

        {/* ── Right panel ── */}
        <div className="space-y-4">
          {/* Quick start */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <h2 className="text-sm font-semibold text-white mb-3">Quick start</h2>
            <div className="space-y-2">
              {templates.map((t) => (
                <div key={t.id} className="flex items-center gap-1">
                  <Link
                    to={`/workouts/new?template=${t.id}`}
                    className="flex items-center justify-between flex-1 px-3 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded bg-orange-500/15 text-orange-500 flex items-center justify-center shrink-0">
                        <Dumbbell size={12} />
                      </div>
                      <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">{t.name}</span>
                    </div>
                    <Plus size={14} className="text-zinc-600 group-hover:text-orange-500 transition-colors" />
                  </Link>
                  <button
                    onClick={() => handleDeleteTemplate(t.id)}
                    disabled={deletingId === t.id}
                    className="p-1.5 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-400/10 disabled:opacity-40 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
              <Link
                to="/workouts/templates/new"
                className="flex items-center justify-center gap-2 w-full px-3 py-2.5 rounded-lg border border-dashed border-zinc-700 hover:border-orange-500/50 hover:bg-orange-500/5 text-zinc-500 hover:text-orange-500 text-sm transition-colors"
              >
                <LayoutTemplate size={13} />
                New template
              </Link>
            </div>
          </div>
        </div>
      </div>
      

      <ConfirmDialog dialog={dialog} onClose={closeDialog} />


    </div>
  );
}
