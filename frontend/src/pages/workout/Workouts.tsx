import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Dumbbell, Clock, ChevronRight, TrendingUp, Trash2, LayoutTemplate, Play } from 'lucide-react';
import { cn } from '../../lib/utils';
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


function formatTimestamp(isoString: string): string {
  return new Date(isoString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}


const MUSCLE_COLORS: Record<Exercise['muscle_group'], string> = {
  chest:     'bg-red-500',
  back:      'bg-emerald-500',
  legs:      'bg-violet-500',
  shoulders: 'bg-red-500',
  arms:      'bg-yellow-500',
  core:      'bg-red-500',
  cardio:    'bg-cyan-500',
};

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function Workout() {
  const [selectedYear,  setSelectedYear]  = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedDay,   setSelectedDay]   = useState<number | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const { dialog, openDialog, closeDialog } = useConfirmDialog();
  const { showToast } = useToast();

  const accessToken = useAuthStore((s) => s.accessToken);

 
  useEffect(() => {
    if (!accessToken) return;
    setLoading(true);
    (async () => {
      try {
        const [sessions, tmpl] = await Promise.all([
          fetchSessions(accessToken, page),
          page === 1 ? fetchTemplates(accessToken) : Promise.resolve(null),
        ]);
        setWorkouts(sessions.results);
        setTotalCount(sessions.count);
        if (tmpl) setTemplates(tmpl);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [accessToken, page]);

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

  const availableYears = useMemo(
    () => [...new Set(workouts.map((w) => new Date(w.started_at).getFullYear()))].sort((a, b) => b - a),
    [workouts],
  );

  const availableMonths = useMemo(() => {
    if (selectedYear === null) return [];
    return [...new Set(
      workouts
        .filter((w) => new Date(w.started_at).getFullYear() === selectedYear)
        .map((w) => new Date(w.started_at).getMonth()),
    )].sort((a, b) => a - b);
  }, [workouts, selectedYear]);

  const availableDays = useMemo(() => {
    if (selectedYear === null || selectedMonth === null) return [];
    return [...new Set(
      workouts
        .filter((w) => {
          const d = new Date(w.started_at);
          return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
        })
        .map((w) => new Date(w.started_at).getDate()),
    )].sort((a, b) => a - b);
  }, [workouts, selectedYear, selectedMonth]);

  const filtered = workouts.filter((w: WorkoutSession) => {
    const d = new Date(w.started_at);
    if (selectedYear  !== null && d.getFullYear() !== selectedYear)  return false;
    if (selectedMonth !== null && d.getMonth()    !== selectedMonth) return false;
    if (selectedDay   !== null && d.getDate()     !== selectedDay)   return false;
    return true;
  });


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
          className="flex items-center gap-2 bg-red-500 hover:bg-red-600 active:scale-95 text-white font-semibold px-5 py-3 rounded-xl transition-all shadow-lg shadow-red-500/20"
        >
          <Play size={16} className="fill-current animate-play-pulse" />
          Start Workout
        </Link>
      </div>

      {/* Mobile-only: horizontal template strip */}
      {templates.length > 0 && (
        <div className="lg:hidden mb-4 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex gap-2 pb-1 w-max">
            {templates.map((t) => (
              <Link
                key={t.id}
                to={`/workouts/new?template=${t.id}`}
                className="flex items-center gap-2 shrink-0 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-sm text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors"
              >
                <Dumbbell size={13} className="text-red-500 shrink-0" />
                <span className="max-w-35 truncate">{t.name}</span>
                <Play size={11} className="text-red-500 shrink-0 fill-current" />
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_272px] gap-6 items-start">
        {/* ── Left column ── */}
        <div className='min-w-80'>

          {/* Date filter */}
          <div className="mb-4 bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2.5">
            {/* Year row */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-medium text-zinc-600 uppercase tracking-wider w-8 shrink-0">Year</span>
              <div className="flex gap-1.5 flex-wrap flex-1">
                {availableYears.length === 0 ? (
                  <span className="text-xs text-zinc-700">No workouts yet</span>
                ) : (
                  availableYears.map((y) => (
                    <button
                      key={y}
                      onClick={() => {
                        if (selectedYear === y) { setSelectedYear(null); setSelectedMonth(null); setSelectedDay(null); }
                        else { setSelectedYear(y); setSelectedMonth(null); setSelectedDay(null); }
                      }}
                      className={cn(
                        'px-3 py-1 rounded-lg text-xs font-semibold border transition-colors',
                        selectedYear === y
                          ? 'bg-red-500 border-red-500 text-white'
                          : 'border-zinc-700 text-zinc-500 hover:text-white hover:border-zinc-600',
                      )}
                    >
                      {y}
                    </button>
                  ))
                )}
              </div>
              {(selectedYear !== null || selectedMonth !== null || selectedDay !== null) && (
                <button
                  onClick={() => { setSelectedYear(null); setSelectedMonth(null); setSelectedDay(null); }}
                  className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors shrink-0"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Month row */}
            {selectedYear !== null && availableMonths.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-medium text-zinc-600 uppercase tracking-wider w-8 shrink-0">Mo</span>
                <div className="flex gap-1.5 flex-wrap">
                  {availableMonths.map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        if (selectedMonth === m) { setSelectedMonth(null); setSelectedDay(null); }
                        else { setSelectedMonth(m); setSelectedDay(null); }
                      }}
                      className={cn(
                        'px-3 py-1 rounded-lg text-xs font-semibold border transition-colors',
                        selectedMonth === m
                          ? 'bg-red-500 border-red-500 text-white'
                          : 'border-zinc-700 text-zinc-500 hover:text-white hover:border-zinc-600',
                      )}
                    >
                      {MONTHS[m]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Day row */}
            {selectedMonth !== null && availableDays.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-medium text-zinc-600 uppercase tracking-wider w-8 shrink-0">Day</span>
                <div className="flex gap-1.5 flex-wrap">
                  {availableDays.map((d) => (
                    <button
                      key={d}
                      onClick={() => setSelectedDay(selectedDay === d ? null : d)}
                      className={cn(
                        'w-8 h-8 rounded-lg text-xs font-semibold border transition-colors',
                        selectedDay === d
                          ? 'bg-red-500 border-red-500 text-white'
                          : 'border-zinc-700 text-zinc-500 hover:text-white hover:border-zinc-600',
                      )}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}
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
            <div key={`${selectedYear}-${selectedMonth}-${selectedDay}`} className="space-y-2">
              {filtered.map((w, i) => (
                <Link
                  key={w.id}
                  to={`/workouts/${w.id}`}
                  className="block bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 transition-colors group animate-fade-slide-up"
                  style={{ animationDelay: `${i * 55}ms` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                        <Dumbbell size={17} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white group-hover:text-red-400 transition-colors">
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

          {/* Pagination */}
          {totalCount > 0 && (
            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                onClick={() => setPage((p) => p - 1)}
                disabled={page === 1}
                className="px-4 py-2 rounded-lg border border-zinc-700 text-xs font-medium text-zinc-400 hover:text-white hover:border-zinc-600 disabled:opacity-30 disabled:cursor-default transition-colors"
              >
                ← Previous
              </button>
              <span className="text-xs text-zinc-600 tabular-nums">
                Page {page} of {Math.ceil(totalCount / 6)}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= Math.ceil(totalCount / 6)}
                className="px-4 py-2 rounded-lg border border-zinc-700 text-xs font-medium text-zinc-400 hover:text-white hover:border-zinc-600 disabled:opacity-30 disabled:cursor-default transition-colors"
              >
                Next →
              </button>
            </div>
          )}
        </div>

        {/* ── Right panel (desktop only) ── */}
        <div className="hidden lg:block space-y-4">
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
                      <div className="w-6 h-6 rounded bg-red-500/15 text-red-500 flex items-center justify-center shrink-0">
                        <Dumbbell size={12} />
                      </div>
                      <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">{t.name}</span>
                    </div>
                    <Plus size={14} className="text-zinc-600 group-hover:text-red-500 transition-colors" />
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
                className="flex items-center justify-center gap-2 w-full px-3 py-2.5 rounded-lg border border-dashed border-zinc-700 hover:border-red-500/50 hover:bg-red-500/5 text-zinc-500 hover:text-red-500 text-sm transition-colors"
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
