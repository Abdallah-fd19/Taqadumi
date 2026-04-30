import { Dumbbell, Flame, Trophy, TrendingUp, ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuthStore } from '../../stores/authStore';
import MuscleHeatmap from '../../components/ui/MuscleHeatmap';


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
  return 'Good evening'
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


interface WorkoutSessionSummary {
  id: string;
  name: string;
  started_at: string;
  ended_at: string | null;
  total_sets: number;
}

interface NutritionLogSummary {
  id: string;
  date: string;           // YYYY-MM-DD
  total_calories: number; // computed from entries by serializer
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
}

interface NutritionGoal {
  id: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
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

const recentWorkouts: WorkoutSessionSummary[] = [
  { id: 'a0000001-0000-0000-0000-000000000000', name: 'Push Day A', started_at: '2026-04-19T07:30:00Z', ended_at: '2026-04-19T08:22:00Z', total_sets: 18 },
  { id: 'a0000002-0000-0000-0000-000000000000', name: 'Pull Day B', started_at: '2026-04-18T18:00:00Z', ended_at: '2026-04-18T18:45:00Z', total_sets: 16 },
  { id: 'a0000003-0000-0000-0000-000000000000', name: 'Leg Day',    started_at: '2026-04-16T17:00:00Z', ended_at: '2026-04-16T18:00:00Z', total_sets: 20 },
];

const todayLog: NutritionLogSummary = {
  id: 'c0000001-0000-0000-0000-000000000000',
  date: '2026-04-20',
  total_calories: 1487,
  total_protein_g: 142,
  total_carbs_g: 98,
  total_fat_g: 52,
};

const nutritionGoal: NutritionGoal = {
  id: 'd0000001-0000-0000-0000-000000000000',
  calories: 2400,
  protein_g: 180,
  carbs_g: 240,
  fat_g: 80,
};

const macroData = [
  { name: 'Protein', grams: todayLog.total_protein_g, goal: nutritionGoal.protein_g, value: todayLog.total_protein_g * 4, fill: '#3b82f6' },
  { name: 'Carbs',   grams: todayLog.total_carbs_g,   goal: nutritionGoal.carbs_g,   value: todayLog.total_carbs_g * 4,   fill: '#eab308' },
  { name: 'Fat',     grams: todayLog.total_fat_g,      goal: nutritionGoal.fat_g,     value: todayLog.total_fat_g * 9,     fill: '#f97316' },
];
const caloriesRemaining = nutritionGoal.calories - todayLog.total_calories;

const monday = (() => {
  const d = new Date();
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
})();

const sunday = new Date(monday);
sunday.setDate(monday.getDate() + 7);

const weekSessions = recentWorkouts.filter((w) => {
  const d = new Date(w.started_at);
  return d >= monday && d < sunday;
});

const weekVolume = 18420;
const weekAvgDuration = 52;

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="px-4 lg:px-4 py-6 max-w-6xl">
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
        <StatCard icon={Dumbbell} label="Total workouts" value="24" sub="this month" accent />
        <StatCard icon={Flame} label="Current streak" value="6 days" sub="personal best: 14" accent />
        <StatCard icon={Trophy} label="PRs this month" value="3" sub="+1 from last month" />
        <StatCard icon={TrendingUp} label="Volume (7d)" value="18,420 kg" sub="+5% vs last week" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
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
            {recentWorkouts.map((w) => (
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
            ))}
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

        {/* Today's Nutrition */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
            <h2 className="text-sm font-semibold text-white">Today's nutrition</h2>
            <Link
              to="/nutrition"
              className="text-xs text-orange-500 hover:text-orange-400 transition-colors flex items-center gap-0.5"
            >
              Log food <ChevronRight size={12} />
            </Link>
          </div>
          <div className="px-4 py-4 space-y-4">
            {/* Donut chart */}
            <div className="relative">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={macroData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                    strokeWidth={0}
                    startAngle={90}
                    endAngle={-270}
                  />
                  <Tooltip
                    formatter={(value, name) => [`${Math.round(Number(value))} kcal`, String(name)]}
                    contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8, fontSize: 12 }}
                    itemStyle={{ color: '#a1a1aa' }}
                    cursor={false}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <p className="text-2xl font-bold text-white tabular-nums">{todayLog.total_calories.toLocaleString()}</p>
                <p className="text-[11px] text-zinc-500">of {nutritionGoal.calories.toLocaleString()} kcal</p>
                <p className={`text-[10px] mt-0.5 ${caloriesRemaining > 0 ? 'text-zinc-600' : 'text-red-400'}`}>
                  {caloriesRemaining > 0 ? `${caloriesRemaining.toLocaleString()} remaining` : 'Goal reached'}
                </p>
              </div>
            </div>

            {/* Macro cards */}
            <div className="grid grid-cols-3 gap-2">
              {macroData.map(({ name, grams, goal, fill }) => (
                <div key={name} className="bg-zinc-800/60 rounded-lg px-2.5 py-2.5">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: fill }} />
                    <span className="text-[11px] text-zinc-500 font-medium">{name}</span>
                  </div>
                  <p className="text-sm font-bold text-white tabular-nums">{grams}g</p>
                  <p className="text-[10px] text-zinc-600">/ {goal}g</p>
                </div>
              ))}
            </div>
          </div>
          <div className="px-4 pb-4">
            <Link
              to="/nutrition"
              className="flex items-center justify-center gap-2 w-full py-2 rounded-lg border border-dashed border-zinc-700 hover:border-orange-500/50 hover:bg-orange-500/5 text-zinc-500 hover:text-orange-500 text-sm transition-colors cursor-pointer"
            >
              <Plus size={14} />
              Add meal
            </Link>
          </div>
        </div>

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
                  const d = new Date(monday);
                  d.setDate(monday.getDate() + i);
                  const dayStr = d.toISOString().slice(0, 10);
                  const hasSession = recentWorkouts.some((w) => w.started_at.slice(0, 10) === dayStr);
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
      </div>

      {/* Muscle heatmap */}
      <div className="mt-4 bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Muscle activity</h2>
        <MuscleHeatmap muscles={muscleActivity} />
      </div>
    </div>
  );
}
