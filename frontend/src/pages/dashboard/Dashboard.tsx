import { useState, useRef, useEffect, useMemo } from 'react';
import { Dumbbell, Flame, Trophy, TrendingUp, ChevronRight, Plus, Play } from 'lucide-react';
import { CircleCheckBig } from '../../components/animate-ui/icons/circle-check-big';
import { Link } from 'react-router-dom';
import { type DayButton } from 'react-day-picker';
import { useAuthStore } from '../../stores/authStore';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import { Calendar } from '../../components/ui/calendar';
import { cn } from '../../lib/utils';
import { fetchSessions, fetchTemplates, type WorkoutSession, type WorkoutTemplate } from '../../api/workouts';

const RADAR_GROUPS = [
  { muscle: 'Chest',     key: 'chest'     },
  { muscle: 'Back',      key: 'back'      },
  { muscle: 'Shoulders', key: 'shoulders' },
  { muscle: 'Arms',      key: 'arms'      },
  { muscle: 'Legs',      key: 'legs'      },
  { muscle: 'Core',      key: 'core'      },
] as const;

function MuscleTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: { muscle: string; daysAgo: number } }> }) {
  if (!active || !payload?.length) return null;
  const { muscle, daysAgo } = payload[0].payload;
  const status = daysAgo <= 1 ? 'Recovering' : daysAgo <= 3 ? 'Healing' : daysAgo <= 6 ? 'Rested' : 'Untrained';
  const when = daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : daysAgo >= 8 ? 'No recent data' : `${daysAgo}d ago`;
  return (
    <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-white">{muscle}</p>
      <p className="text-zinc-400 mt-0.5">{status} · {when}</p>
    </div>
  );
}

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
          accent ? 'bg-red-500/15 text-red-500' : 'bg-zinc-800 text-zinc-400'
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
          !hasWorkout && 'data-[selected-single=true]:bg-red-500',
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
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMonthly, setViewMonthly] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    (async () => {
      try {
        const [sessionData, templateData] = await Promise.all([
          fetchSessions(accessToken),
          fetchTemplates(accessToken),
        ]);
        setSessions(sessionData.results);
        setTemplates(templateData);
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

  const radarData = useMemo(() => {
    const now = Date.now();
    return RADAR_GROUPS.map(({ muscle, key }) => {
      let latestMs = 0;
      for (const session of sessions) {
        if (session.session_exercises.some((se) => se.exercise.muscle_group === key)) {
          const ms = new Date(session.started_at).getTime();
          if (ms > latestMs) latestMs = ms;
        }
      }
      const daysAgo = latestMs === 0 ? 8 : Math.floor((now - latestMs) / (1000 * 60 * 60 * 24));
      return { muscle, daysAgo, value: Math.max(0, 7 - daysAgo) };
    });
  }, [sessions]);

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
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard icon={Dumbbell} label="Total workouts" value={String(sessions.length)} sub="all time" accent />
        <StatCard icon={Flame} label="This week" value={String(weekSessions.length)} sub="sessions" accent />
        <StatCard icon={Trophy} label="Week volume" value={weekVolume >= 1000 ? `${(weekVolume / 1000).toFixed(1)}k kg` : `${weekVolume} kg`} />
        <StatCard icon={TrendingUp} label="Avg duration" value={weekAvgDuration ? `${weekAvgDuration} min` : '—'} sub="this week" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Quick Start */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex">
          {/* Left: template list */}
          <div className="flex flex-col flex-1 min-w-0 border-r border-zinc-800">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 shrink-0">
              <h2 className="text-sm font-semibold text-white">Quick start</h2>
              <Link
                to="/workouts/templates"
                className="text-xs text-white hover:text-red-400 transition-colors flex items-center gap-0.5"
              >
                Manage <ChevronRight size={12} />
              </Link>
            </div>
            <div className="flex-1 divide-y divide-zinc-800">
              {loading ? (
                <p className="px-4 py-6 text-sm text-zinc-500 text-center">Loading…</p>
              ) : templates.length === 0 ? (
                <p className="px-4 py-6 text-sm text-zinc-500 text-center">No templates yet</p>
              ) : (
                templates.slice(0, 4).map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-4 py-3 gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{t.name}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {t.template_exercises.length} exercise{t.template_exercises.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <Link
                      to={`/workouts/new?template=${t.id}`}
                      className="flex items-center gap-1 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors shrink-0 cursor-pointer"
                    >
                      <Play size={10} className="fill-current" />
                      Start
                    </Link>
                  </div>
                ))
              )}
            </div>            
          </div>

          {/* Right: new template */}
          <div className="w-40 shrink-0 flex flex-col items-center justify-center gap-4 p-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400">
              <Plus size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white leading-tight">New template</p>
              <p className="text-xs text-zinc-500 mt-1 leading-snug">Build your training split</p>
            </div>
            <Link
              to="/workouts/templates/new"
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Create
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
              className="text-xs text-red-500 hover:text-red-400 transition-colors cursor-pointer"
            >
              {viewMonthly ? 'This week' : 'Monthly'}
            </button>
          </div>

          {viewMonthly ? (
            <Calendar
              mode="single"
              className="mx-auto w-full [--cell-size:2.25rem] text-white overflow-y-scroll max-h-60.25 scrollbar-red"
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

      {/* Muscle activity radar */}
      <div className="mt-4 bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-white mb-0.5">Muscle activity</h2>
        <p className="text-xs text-zinc-500 mb-2">Freshness by muscle group — outer edge = trained today</p>
        <ResponsiveContainer width="100%" height={260}>
          <RadarChart data={radarData} margin={{ top: 10, right: 24, bottom: 10, left: 24 }}>
            <PolarGrid stroke="#3f3f46" />
            <PolarAngleAxis dataKey="muscle" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
            <Radar dataKey="value" stroke="#ef4444" fill="#ef4444" fillOpacity={0.15} strokeWidth={1.5} />
            <Tooltip content={<MuscleTooltip />} />
          </RadarChart>
        </ResponsiveContainer>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-1">
          {([
            { color: '#ef4444', label: 'Recovering', sub: '0–1d' },
            { color: '#b45309', label: 'Healing',    sub: '2–3d' },
            { color: '#52525b', label: 'Rested',     sub: '4–6d' },
            { color: '#3f3f46', label: 'Untrained',  sub: '7d+'  },
          ] as const).map(({ color, label, sub }) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
              <span className="text-xs text-zinc-400">{label} <span className="text-zinc-600">{sub}</span></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
