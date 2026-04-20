import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Dumbbell, Clock, ChevronRight, TrendingUp, Flame, Trophy, Search } from 'lucide-react';

interface Exercise {
  id: string;
  name: string;
  muscle_group: 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'cardio';
  equipment: 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'other';
}

interface SessionExercise {
  id: string;
  exercise: Exercise;
  order: number;
  notes: string | null;
}

interface WorkoutSession {
  id: string;
  name: string;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  session_exercises: SessionExercise[];
  total_sets: number;
  total_volume_kg: number;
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

const workouts: WorkoutSession[] = [
  {
    id: 'a0000001-0000-0000-0000-000000000000',
    name: 'Push Day A',
    started_at: '2026-04-19T07:30:00Z',
    ended_at: '2026-04-19T08:22:00Z',
    notes: null,
    session_exercises: [
      { id: 'b0000001-0000-0000-0000-000000000000', exercise: { id: 'e0000001-0000-0000-0000-000000000000', name: 'Bench Press',     muscle_group: 'chest',     equipment: 'barbell'    }, order: 0, notes: null },
      { id: 'b0000002-0000-0000-0000-000000000000', exercise: { id: 'e0000002-0000-0000-0000-000000000000', name: 'Overhead Press',  muscle_group: 'shoulders', equipment: 'barbell'    }, order: 1, notes: null },
      { id: 'b0000003-0000-0000-0000-000000000000', exercise: { id: 'e0000003-0000-0000-0000-000000000000', name: 'Tricep Pushdown', muscle_group: 'arms',      equipment: 'cable'      }, order: 2, notes: null },
    ],
    total_sets: 18,
    total_volume_kg: 6240,
  },
  {
    id: 'a0000002-0000-0000-0000-000000000000',
    name: 'Pull Day B',
    started_at: '2026-04-18T18:00:00Z',
    ended_at: '2026-04-18T18:45:00Z',
    notes: null,
    session_exercises: [
      { id: 'b0000004-0000-0000-0000-000000000000', exercise: { id: 'e0000004-0000-0000-0000-000000000000', name: 'Deadlift',    muscle_group: 'back', equipment: 'barbell'    }, order: 0, notes: null },
      { id: 'b0000005-0000-0000-0000-000000000000', exercise: { id: 'e0000005-0000-0000-0000-000000000000', name: 'Barbell Row', muscle_group: 'back', equipment: 'barbell'    }, order: 1, notes: null },
      { id: 'b0000006-0000-0000-0000-000000000000', exercise: { id: 'e0000006-0000-0000-0000-000000000000', name: 'Pull-ups',    muscle_group: 'back', equipment: 'bodyweight' }, order: 2, notes: null },
    ],
    total_sets: 16,
    total_volume_kg: 5100,
  },
  {
    id: 'a0000003-0000-0000-0000-000000000000',
    name: 'Leg Day',
    started_at: '2026-04-16T17:00:00Z',
    ended_at: '2026-04-16T18:00:00Z',
    notes: null,
    session_exercises: [
      { id: 'b0000007-0000-0000-0000-000000000000', exercise: { id: 'e0000007-0000-0000-0000-000000000000', name: 'Squat',             muscle_group: 'legs', equipment: 'barbell' }, order: 0, notes: null },
      { id: 'b0000008-0000-0000-0000-000000000000', exercise: { id: 'e0000008-0000-0000-0000-000000000000', name: 'Leg Press',         muscle_group: 'legs', equipment: 'machine' }, order: 1, notes: null },
      { id: 'b0000009-0000-0000-0000-000000000000', exercise: { id: 'e0000009-0000-0000-0000-000000000000', name: 'Romanian Deadlift', muscle_group: 'legs', equipment: 'barbell' }, order: 2, notes: null },
    ],
    total_sets: 20,
    total_volume_kg: 8840,
  },
  {
    id: 'a0000004-0000-0000-0000-000000000000',
    name: 'Push Day A',
    started_at: '2026-04-07T07:00:00Z',
    ended_at: '2026-04-07T07:50:00Z',
    notes: null,
    session_exercises: [
      { id: 'b000000a-0000-0000-0000-000000000000', exercise: { id: 'e0000001-0000-0000-0000-000000000000', name: 'Bench Press',     muscle_group: 'chest',     equipment: 'barbell'  }, order: 0, notes: null },
      { id: 'b000000b-0000-0000-0000-000000000000', exercise: { id: 'e0000002-0000-0000-0000-000000000000', name: 'Overhead Press',  muscle_group: 'shoulders', equipment: 'barbell'  }, order: 1, notes: null },
      { id: 'b000000c-0000-0000-0000-000000000000', exercise: { id: 'e000000a-0000-0000-0000-000000000000', name: 'Incline DB Press', muscle_group: 'chest',     equipment: 'dumbbell' }, order: 2, notes: null },
    ],
    total_sets: 17,
    total_volume_kg: 6020,
  },
  {
    id: 'a0000005-0000-0000-0000-000000000000',
    name: 'Pull Day B',
    started_at: '2026-03-31T18:30:00Z',
    ended_at: '2026-03-31T19:13:00Z',
    notes: null,
    session_exercises: [
      { id: 'b000000d-0000-0000-0000-000000000000', exercise: { id: 'e0000004-0000-0000-0000-000000000000', name: 'Deadlift',   muscle_group: 'back',      equipment: 'barbell' }, order: 0, notes: null },
      { id: 'b000000e-0000-0000-0000-000000000000', exercise: { id: 'e000000b-0000-0000-0000-000000000000', name: 'Cable Row',  muscle_group: 'back',      equipment: 'cable'   }, order: 1, notes: null },
      { id: 'b000000f-0000-0000-0000-000000000000', exercise: { id: 'e000000c-0000-0000-0000-000000000000', name: 'Face Pulls', muscle_group: 'shoulders', equipment: 'cable'   }, order: 2, notes: null },
    ],
    total_sets: 15,
    total_volume_kg: 4980,
  },
];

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

  const filtered = workouts.filter((w) => {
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

  // Right panel: this-week stats
  const cutoff7 = new Date();
  cutoff7.setDate(cutoff7.getDate() - 7);
  const weekSessions = workouts.filter((w) => new Date(w.started_at) >= cutoff7);
  const weekVolume = weekSessions.reduce((s, w) => s + w.total_volume_kg, 0);
  const weekAvgDuration =
    weekSessions.length > 0
      ? Math.round(
          weekSessions.reduce((s, w) => {
            if (!w.ended_at) return s;
            return s + (new Date(w.ended_at).getTime() - new Date(w.started_at).getTime()) / 60000;
          }, 0) / weekSessions.length,
        )
      : 0;

  // Right panel: muscle breakdown across all sessions
  const muscleCounts = workouts.reduce<Record<string, number>>((acc, w) => {
    w.session_exercises.forEach((se) => {
      acc[se.exercise.muscle_group] = (acc[se.exercise.muscle_group] ?? 0) + 1;
    });
    return acc;
  }, {});
  const muscleBreakdown = Object.entries(muscleCounts).sort((a, b) => b[1] - a[1]);
  const maxCount = muscleBreakdown[0]?.[1] ?? 1;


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
              { icon: Dumbbell, label: 'Total',  value: '24', sub: 'this month', accent: true },
              { icon: Flame,    label: 'Streak', value: '6d', sub: 'best: 14d',  accent: true },
              { icon: Trophy,   label: 'PRs',    value: '3',  sub: 'this month', accent: false },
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
          {filtered.length === 0 ? (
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
                    <ChevronRight size={14} className="text-zinc-700 group-hover:text-zinc-400 transition-colors shrink-0 mt-1" />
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
          {/* This week */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <h2 className="text-sm font-semibold text-white mb-4">This week</h2>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-xl font-bold text-white animate-pop-in">{weekSessions.length}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">sessions</p>
              </div>
              <div>
                <p className="text-xl font-bold text-white animate-pop-in" style={{ animationDelay: '80ms' }}>
                  {weekVolume >= 1000 ? `${(weekVolume / 1000).toFixed(1)}k` : weekVolume}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">kg volume</p>
              </div>
              <div>
                <p className="text-xl font-bold text-white animate-pop-in" style={{ animationDelay: '160ms' }}>{weekAvgDuration}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">avg min</p>
              </div>
            </div>

            {/* Day dots */}
            <div className="mt-4 pt-4 border-t border-zinc-800">
              <p className="text-[11px] text-zinc-600 mb-2">Mon – Sun</p>
              <div className="flex gap-1.5">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => {
                  // Apr 14 = Mon of this week (today = Apr 20 = Sun)
                  const weekStart = new Date('2026-04-14T00:00:00Z');
                  weekStart.setDate(weekStart.getDate() + i);
                  const dayStr = weekStart.toISOString().slice(0, 10);
                  const hasSession = workouts.some((w) => w.started_at.slice(0, 10) === dayStr);
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div className={`w-full aspect-square rounded-md ${hasSession ? 'bg-orange-500' : 'bg-zinc-800'}`} />
                      <span className="text-[10px] text-zinc-600">{day}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Muscle focus */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <h2 className="text-sm font-semibold text-white mb-4">Muscle focus</h2>
            <div className="space-y-3">
              {muscleBreakdown.map(([group, count], i) => (
                <div key={group}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs text-zinc-400 capitalize">{group}</span>
                    <span className="text-xs text-zinc-600">{count} {count === 1 ? 'exercise' : 'exercises'}</span>
                  </div>
                  <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full animate-bar-fill ${MUSCLE_COLORS[group as Exercise['muscle_group']] ?? 'bg-zinc-600'}`}
                      style={{
                        '--bar-width': `${(count / maxCount) * 100}%`,
                        animationDelay: `${i * 80}ms`,
                      } as React.CSSProperties}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <h2 className="text-sm font-semibold text-white mb-3">Quick start</h2>
            <div className="space-y-2">
              {['Push Day A', 'Pull Day B', 'Leg Day'].map((name) => (
                <Link
                  key={name}
                  to="/workouts/new"
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded bg-orange-500/15 text-orange-500 flex items-center justify-center shrink-0">
                      <Dumbbell size={12} />
                    </div>
                    <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">{name}</span>
                  </div>
                  <Plus size={14} className="text-zinc-600 group-hover:text-orange-500 transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
