import { useState, useRef, useEffect, useMemo } from 'react';
import { Dumbbell, Flame, Trophy, TrendingUp, ChevronRight, Plus } from 'lucide-react';
import { CircleCheckBig } from '../../components/animate-ui/icons/circle-check-big';
import { Link } from 'react-router-dom';
import { type DayButton } from 'react-day-picker';
import { useAuthStore } from '../../stores/authStore';
import MuscleHeatmap from '../../components/ui/MuscleHeatmap';
import { Calendar } from '../../components/ui/calendar';
import { cn } from '../../lib/utils';
import { fetchSessions, type WorkoutSession } from '../../api/workouts';

const muscleActivity = [
  { id: 'front-deltoids' as const, label: 'Shoulders', daysAgo: 0 },
  { id: 'chest'          as const, label: 'Chest',     daysAgo: 0 },
  { id: 'triceps'        as const, label: 'Triceps',   daysAgo: 0 },
  { id: 'biceps'         as const, label: 'Biceps',    daysAgo: 1 },
  { id: 'forearm'        as const, label: 'Forearms',  daysAgo: 1 },
  { id: 'quadriceps'     as const, label: 'Quads',     daysAgo: 3 },
  { id: 'calves'         as const, label: 'Calves',    daysAgo: 3 },
  { id: 'obliques'       as const, label: 'Obliques',  daysAgo: 7 },
  { id: 'abs'            as const, label: 'Abs',       daysAgo: 7 },
];

function greeting() {
  const h = new Date().getHours();
  if (h > 0 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  return 'Good evening';
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-start gap-3">
      <div
        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
          accent ? 'bg-orange-500/15 text-orange-500' : 'bg-zinc-800 text-zinc-400'
        }`}
      >
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-zinc-500 font-medium">{label}</p>
        <p className="text-xl font-bold text-white leading-tight">{value}</p>
        {sub && <p className="text-xs text-zinc-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function durationMin(startedAt: string, endedAt: string | null): string {
  if (!endedAt) return 'In progress';
  const mins = Math.round(
    (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 60000,
  );
  return `${mins} min`;
}

function relativeDate(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays} days ago`;
}

function getMonday() {
  const d = new Date();
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
}

function makeWorkoutDayButton(workoutDates: Set<string>) {
  return function WorkoutDayButton({
    day,
    modifiers,
    className,
    children,
    ...props
  }: React.ComponentProps<typeof DayButton>) {
    const ref = useRef<HTMLButtonElement>(null);
    useEffect(() => {
      if (modifiers.focused) ref.current?.focus();
    }, [modifiers.focused]);

    const d = day.date;
    const localStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hasWorkout = workoutDates.has(localStr);

    return (
      <button
        ref={ref}
        data-day={day.date.toLocaleDateString()}
        data-selected-single={
          modifiers.selected &&
          !modifiers.range_start &&
          !modifiers.range_end &&
          !modifiers.range_middle
        }
        data-range-start={modifiers.range_start}
        data-range-end={modifiers.range_end}
        data-range-middle={modifiers.range_middle}
        className={cn(
          'flex aspect-square h-auto w-full min-w-[--cell-size] items-center justify-center rounded-md text-sm font-normal transition-colors',
          'hover:bg-zinc-700 text-white',
          hasWorkout && 'border-b-2 border-green-500 rounded-none',
          !hasWorkout && 'data-[selected-single=true]:bg-orange-500',
          className
        )}
        {...props}
      >
        {hasWorkout ? <CircleCheckBig animateOnHover size={14} className="text-green-500" /> : children}
      </button>
    );
  };
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMonthly, setViewMonthly] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    (async () => {
      try {
        const data = await fetchSessions(accessToken);
        setSessions(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [accessToken]);

  const monday = useMemo(getMonday, []);
  const nextMonday = useMemo(() => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + 7);
    return d;
  }, [monday]);

  const recentWorkouts = useMemo(
    () => sessions.slice().sort((a, b) =>
      new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
    ).slice(0, 3),
    [sessions]
  );

  const weekSessions = useMemo(
    () => sessions.filter((w) => {
      const d = new Date(w.started_at);
      return d >= monday && d < nextMonday;
    }),
    [sessions, monday, nextMonday]
  );

  const weekVolume = useMemo(
    () => weekSessions.reduce((sum, w) => sum + w.total_volume_kg, 0),
    [weekSessions]
  );

  const weekAvgDuration = useMemo(() => {
    const finished = weekSessions.filter((w) => w.ended_at);
    if (!finished.length) return 0;
    const total = finished.reduce(
      (sum, w) =>
        sum + (new Date(w.ended_at!).getTime() - new Date(w.started_at).getTime()) / 60000,
      0
    );
    return Math.round(total / finished.length);
  }, [weekSessions]);

  const workoutDateStrings = useMemo(
    () => new Set(sessions.map((w) => {
      const d = new Date(w.started_at);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })),
    [sessions]
  );

  const WorkoutDayButton = useMemo(
    () => makeWorkoutDayButton(workoutDateStrings),
    [workoutDateStrings]
  );

  return (
    <div className="px-4 lg:px-4 py-6 ">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {greeting()}, {user?.username}
          </h1>
          <p className="text-zinc-500 text-sm mt-0.5">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        <Link
          to="/workouts/new"
          className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
        >
          <Plus size={16} />
          Log workout
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard icon={Dumbbell} label="Total workouts" value={String(sessions.length)} sub="all time" accent />
        <StatCard icon={Flame} label="This week" value={String(weekSessions.length)} sub="sessions" accent />
        <StatCard icon={Trophy} label="Week volume" value={weekVolume >= 1000 ? `${(weekVolume / 1000).toFixed(1)}k kg` : `${weekVolume} kg`} />
        <StatCard icon={TrendingUp} label="Avg duration" value={weekAvgDuration ? `${weekAvgDuration} min` : '—'} sub="this week" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Recent Workouts */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
            <h2 className="text-sm font-semibold text-white">Recent workouts</h2>
            <Link
              to="/workouts"
              className="text-xs text-orange-500 hover:text-orange-400 transition-colors flex items-center gap-0.5"
            >
              View all <ChevronRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-zinc-800">
            {loading ? (
              <p className="px-4 py-6 text-sm text-zinc-500 text-center">Loading…</p>
            ) : recentWorkouts.length === 0 ? (
              <p className="px-4 py-6 text-sm text-zinc-500 text-center">No workouts yet</p>
            ) : (
              recentWorkouts.map((w) => (
                <Link
                  key={w.id}
                  to={`/workouts/${w.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-zinc-800/50 transition-colors group"
                >
                  <div>
                    <p className="text-sm font-medium text-white group-hover:text-orange-400 transition-colors">
                      {w.name}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {relativeDate(w.started_at)} · {w.total_sets} sets · {durationMin(w.started_at, w.ended_at)}
                    </p>
                  </div>
                  <ChevronRight size={14} className="text-zinc-700 group-hover:text-zinc-400 transition-colors" />
                </Link>
              ))
            )}
          </div>
          <div className="px-4 py-3 border-t border-zinc-800">
            <Link
              to="/workouts/new"
              className="flex items-center justify-center gap-2 w-full py-2 rounded-lg border border-dashed border-zinc-700 hover:border-orange-500/50 hover:bg-orange-500/5 text-zinc-500 hover:text-orange-500 text-sm transition-colors cursor-pointer"
            >
              <Plus size={14} />
              Start a workout
            </Link>
          </div>
        </div>

        {/* This week / Monthly */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">
              {viewMonthly ? 'Monthly view' : 'This week'}
            </h2>
            <button
              onClick={() => setViewMonthly((prev) => !prev)}
              className="text-xs text-orange-500 hover:text-orange-400 transition-colors cursor-pointer"
            >
              {viewMonthly ? 'This week' : 'Monthly'}
            </button>
          </div>

          {viewMonthly ? (
            <Calendar
              mode="single"
              className="mx-auto w-full [--cell-size:2.25rem] text-white overflow-y-scroll max-h-60.25 scrollbar-orange"
              classNames={{
                weekday: 'text-zinc-400 flex-1 select-none rounded-md text-[0.8rem] font-normal',
                outside: 'text-zinc-600 aria-selected:text-zinc-600',
                today: 'bg-zinc-700 rounded-md text-white',
              }}
              components={{ DayButton: WorkoutDayButton }}
            />
          ) : (
            <>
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
                  <p className="text-xl font-bold text-white animate-pop-in" style={{ animationDelay: '160ms' }}>
                    {weekAvgDuration || '—'}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">avg min</p>
                </div>
              </div>

              {/* Day dots */}
              <div className="mt-4 pt-4 border-t border-zinc-800">
                <p className="text-[11px] text-zinc-600 mb-2">Mon – Sun</p>
                <div className="flex gap-1.5">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => {
                    const d = new Date(monday);
                    d.setDate(monday.getDate() + i);
                    const dayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    const hasSession = workoutDateStrings.has(dayStr);
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div className={cn('w-full aspect-square flex items-center justify-center', hasSession ? 'border-b-2 border-green-500' : 'bg-zinc-800 rounded-md')}>
                          {hasSession && <CircleCheckBig animateOnHover size={14} className="text-green-500" />}
                        </div>
                        <span className="text-[10px] text-zinc-600">{day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Muscle heatmap */}
      <div className="mt-4 bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Muscle activity</h2>
        <MuscleHeatmap muscles={muscleActivity} />
      </div>
    </div>
  );
}
