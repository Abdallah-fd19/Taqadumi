import { Dumbbell, Flame, Trophy, TrendingUp, ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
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
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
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

function MacroBar({
  label,
  current,
  goal,
  color,
}: {
  label: string;
  current: number;
  goal: number;
  color: string;
}) {
  const pct = Math.min((current / goal) * 100, 100);
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-zinc-400 font-medium">{label}</span>
        <span className="text-zinc-500">
          {current}g <span className="text-zinc-700">/</span> {goal}g
        </span>
      </div>
      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

const recentWorkouts = [
  { id: 1, name: 'Push Day A', date: 'Today', sets: 18, duration: '52 min' },
  { id: 2, name: 'Pull Day B', date: 'Yesterday', sets: 16, duration: '45 min' },
  { id: 3, name: 'Leg Day', date: '3 days ago', sets: 20, duration: '60 min' },
];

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
                    {w.date} · {w.sets} sets · {w.duration}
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
          <div className="px-4 py-4">
            {/* Calorie ring */}
            <div className="flex items-center gap-4 mb-5">
              <div
                className="relative w-20 h-20 shrink-0 rounded-full"
                style={{ background: 'conic-gradient(#f97316 223deg, #27272a 0deg)' }}
              >
                <div className="absolute inset-1.75 rounded-full bg-zinc-900 flex flex-col items-center justify-center">
                  <span className="text-base font-bold text-white leading-none">1,487</span>
                  <span className="text-[10px] text-zinc-500">/ 2,400</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">1,487 kcal</p>
                <p className="text-xs text-zinc-500">913 kcal remaining</p>
                <div className="flex gap-3 mt-2">
                  {[
                    { label: 'P', value: '142g', color: 'text-blue-400' },
                    { label: 'C', value: '98g', color: 'text-yellow-400' },
                    { label: 'F', value: '52g', color: 'text-red-400' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="text-center">
                      <p className={`text-xs font-bold ${color}`}>{value}</p>
                      <p className="text-[10px] text-zinc-600">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Macro bars */}
            <div className="space-y-3">
              <MacroBar label="Protein" current={142} goal={180} color="bg-blue-500" />
              <MacroBar label="Carbs"   current={98}  goal={240} color="bg-yellow-500" />
              <MacroBar label="Fat"     current={52}  goal={80}  color="bg-red-500" />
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
      </div>

      {/* Muscle heatmap */}
      <div className="mt-4 bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-white mb-4">Muscle activity</h2>
        <MuscleHeatmap muscles={muscleActivity} />
      </div>
    </div>
  );
}
