import { useState } from 'react';
import Model from 'react-body-highlighter';

export type MuscleId =
  | 'chest' | 'front-deltoids' | 'back-deltoids' | 'triceps' | 'biceps'
  | 'forearm' | 'abs' | 'obliques' | 'trapezius' | 'upper-back' | 'lower-back'
  | 'quadriceps' | 'hamstring' | 'calves' | 'gluteal' | 'adductor';

export interface MuscleDatum {
  id: MuscleId;
  label: string;
  daysAgo: number;
}

// Days ago → frequency level (1–3) used as "how many synthetic sessions" hit this muscle
function intensityOf(days: number): number {
  if (days <= 1) return 3;
  if (days <= 3) return 2;
  if (days <= 6) return 1;
  return 0;
}

function heatColor(days: number): string {
  if (days <= 1) return '#f97316';
  if (days <= 3) return '#c2410c';
  if (days <= 6) return '#52525b';
  return '#3f3f46';
}

function statusLabel(days: number): string {
  if (days <= 1) return 'Recovering';
  if (days <= 3) return 'Healing';
  if (days <= 6) return 'Rested';
  return 'Untrained';
}

const LEGEND = [
  { color: '#f97316', label: 'Recovering', sub: '0–1d' },
  { color: '#c2410c', label: 'Healing',    sub: '2–3d' },
  { color: '#52525b', label: 'Rested',     sub: '4–6d' },
  { color: '#3f3f46', label: 'Untrained',  sub: '7d+'  },
];

export default function MuscleHeatmap({ muscles }: { muscles: MuscleDatum[] }) {
  const [view, setView] = useState<'anterior' | 'posterior'>('anterior');

  // Build synthetic exercise data: a muscle at intensity N appears in sessions 1…N.
  // The library colors by frequency (how many exercises hit the muscle),
  // so intensity 3 → highlightedColors[2], intensity 1 → highlightedColors[0].
  const modelData = [1, 2, 3].map((level) => ({
    name: `session_${level}`,
    muscles: muscles
      .filter((m) => intensityOf(m.daysAgo) >= level)
      .map((m) => m.id),
  }));

  const frontMuscles = muscles.filter((m) =>
    ['chest', 'front-deltoids', 'biceps', 'triceps', 'forearm',
     'abs', 'obliques', 'quadriceps', 'calves', 'adductor'].includes(m.id)
  );
  const backMuscles = muscles.filter((m) =>
    ['trapezius', 'upper-back', 'lower-back', 'back-deltoids',
     'gluteal', 'hamstring', 'calves'].includes(m.id)
  );
  const visibleMuscles = view === 'anterior' ? frontMuscles : backMuscles;

  return (
    <div className="flex flex-col sm:flex-row gap-6 items-start">
      {/* Figure column */}
      <div className="shrink-0 flex flex-col items-center gap-3">
        {/* Front / Back toggle */}
        <div className="flex bg-zinc-800 rounded-lg p-0.5 gap-0.5">
          {(['anterior', 'posterior'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer capitalize ${
                view === v
                  ? 'bg-zinc-700 text-white'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {v === 'anterior' ? 'Front' : 'Back'}
            </button>
          ))}
        </div>

        {/* Model */}
        <Model
          data={modelData}
          type={view}
          style={{ width: '160px' }}
          bodyColor="#27272a"
          highlightedColors={['#52525b', '#c2410c', '#f97316']}
        />
      </div>

      {/* Right column */}
      <div className="flex-1 min-w-0">
        {/* Legend */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mb-5">
          {LEGEND.map(({ color, label, sub }) => (
            <div key={label} className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: color }} />
              <span className="text-xs text-zinc-400">
                {label}
                <span className="text-zinc-600 ml-1">{sub}</span>
              </span>
            </div>
          ))}
        </div>

        {/* Muscle list for current view */}
        <p className="text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
          {view === 'anterior' ? 'Front' : 'Back'} muscles
        </p>
        <div className="space-y-1">
          {visibleMuscles.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-0.5">
              <div className="flex items-center gap-2">
                <div
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: heatColor(m.daysAgo) }}
                />
                <span className="text-xs text-zinc-400">{m.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs" style={{ color: heatColor(m.daysAgo) }}>
                  {statusLabel(m.daysAgo)}
                </span>
                <span className="text-xs text-zinc-700">
                  {m.daysAgo === 0 ? 'Today' : m.daysAgo === 1 ? 'Yesterday' : `${m.daysAgo}d ago`}
                </span>
              </div>
            </div>
          ))}
          {visibleMuscles.length === 0 && (
            <p className="text-xs text-zinc-600">No data for this view</p>
          )}
        </div>
      </div>
    </div>
  );
}
