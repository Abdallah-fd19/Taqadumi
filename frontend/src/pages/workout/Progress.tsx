import { useState, useEffect, useRef } from 'react';
import { Search, TrendingUp, Trophy, Layers, Dumbbell, ChevronDown } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';
import { useAuthStore } from '../../stores/authStore';
import {
  fetchExercises, fetchProgress, fetchTemplates,
  type Exercise, type ExerciseProgress, type WorkoutTemplate,
} from '../../api/workouts';

function StatCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg bg-red-500/15 text-red-500 flex items-center justify-center shrink-0">
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs text-zinc-500 font-medium">{label}</p>
        <p className="text-xl font-bold text-white leading-tight">{value}</p>
      </div>
    </div>
  );
}


function MiniTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs shadow-xl">
      {label && <p className="text-zinc-400 mb-0.5">{label}</p>}
      <p className="text-white font-semibold">{payload[0].value} kg</p>
    </div>
  );
}

function TemplateExerciseCard({ exercise, progress }: { exercise: Exercise; progress: ExerciseProgress | null }) {
  const chartData = progress?.history.map((h) => ({
    date: h.date.slice(5),
    weight: h.max_weight_kg,
  })) ?? [];

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-white font-semibold text-sm">{exercise.name}</h3>
          <span className="text-xs text-zinc-500 capitalize">{exercise.muscle_group}</span>
        </div>
        {progress?.pr_weight_kg ? (
          <div className="flex items-center gap-1 text-amber-400">
            <Trophy size={13} />
            <span className="text-xs font-bold">{progress.pr_weight_kg} kg</span>
          </div>
        ) : null}
      </div>

      <div className="flex gap-5 mb-3">
        <div>
          <p className="text-[11px] text-zinc-500">Sessions</p>
          <p className="text-sm text-white font-semibold">{progress?.total_sessions ?? '—'}</p>
        </div>
        <div>
          <p className="text-[11px] text-zinc-500">Total sets</p>
          <p className="text-sm text-white font-semibold">{progress?.total_sets ?? '—'}</p>
        </div>
      </div>

      {chartData.length > 0 ? (
        <ResponsiveContainer width="100%" height={80}>
          <LineChart data={chartData} margin={{ top: 2, right: 4, bottom: 0, left: -40 }}>
            <XAxis dataKey="date" hide />
            <YAxis tick={false} axisLine={false} tickLine={false} />
            <Tooltip content={<MiniTooltip />} />
            <Line
              type="monotone"
              dataKey="weight"
              stroke="#ef4444"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3, fill: '#ef4444' }}
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-xs text-zinc-600 text-center py-4">No data yet</p>
      )}
    </div>
  );
}

export default function Progress() {
  const accessToken = useAuthStore((s) => s.accessToken);

  const [mode, setMode] = useState<'exercise' | 'template'>('exercise');

  // Exercise mode
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Exercise[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [progress, setProgress] = useState<ExerciseProgress | null>(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [chartMetric, setChartMetric] = useState<'weight' | 'volume'>('weight');
  const [showAllHistory, setShowAllHistory] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Template mode
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<WorkoutTemplate | null>(null);
  const [templateProgress, setTemplateProgress] = useState<Record<string, ExerciseProgress>>({});
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [loadingTemplateProgress, setLoadingTemplateProgress] = useState(false);
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);
  const templateDropdownRef = useRef<HTMLDivElement>(null);

  // Search exercises
  useEffect(() => {
    if (!accessToken || !search.trim()) {
      setResults([]);
      return;
    }
    setLoadingSearch(true);
    const timeout = setTimeout(async () => {
      try {
        const data = await fetchExercises(accessToken, { search: search.trim() });
        setResults(data.results);
        setShowDropdown(true);
      } catch {
        setResults([]);
      } finally {
        setLoadingSearch(false);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, accessToken]);

  // Fetch progress when exercise selected
  useEffect(() => {
    if (!accessToken || !selected) return;
    setLoadingProgress(true);
    (async () => {
      try {
        const data = await fetchProgress(accessToken, selected.id);
        setProgress(data);
      } catch {
        setProgress(null);
      } finally {
        setLoadingProgress(false);
      }
    })();
  }, [selected, accessToken]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
      if (templateDropdownRef.current && !templateDropdownRef.current.contains(e.target as Node)) {
        setShowTemplateDropdown(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  // Fetch templates once on mount
  useEffect(() => {
    if (!accessToken || templates.length > 0) return;
    setLoadingTemplates(true);
    (async () => {
      try {
        const data = await fetchTemplates(accessToken);
        setTemplates(data);
      } catch {
        // silent
      } finally {
        setLoadingTemplates(false);
      }
    })();
  }, [accessToken, templates.length]);

  // Fetch progress for all exercises in selected template in parallel
  useEffect(() => {
    if (!accessToken || !selectedTemplate) return;
    setLoadingTemplateProgress(true);
    setTemplateProgress({});
    (async () => {
      try {
        const entries = await Promise.all(
          selectedTemplate.template_exercises.map(async (te) => {
            const p = await fetchProgress(accessToken, te.exercise.id);
            return [te.exercise.id, p] as const;
          }),
        );
        setTemplateProgress(Object.fromEntries(entries));
      } catch {
        // partial results handled via individual keys
      } finally {
        setLoadingTemplateProgress(false);
      }
    })();
  }, [selectedTemplate, accessToken]);

  function selectExercise(ex: Exercise) {
    setSelected(ex);
    setSearch(ex.name);
    setShowDropdown(false);
    setProgress(null);
    setShowAllHistory(false);
  }

  const chartData = progress?.history.map((h) => ({
    date: h.date.slice(5),
    weight: h.max_weight_kg,
    volume: Math.round(h.total_volume_kg),
    label: h.session_name,
  })) ?? [];

  return (
    <div className="px-4 py-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Progress</h1>
        <p className="text-zinc-500 text-sm mt-0.5">Track your strength over time</p>
      </div>

      {/* Mode toggle */}
      <div className="flex gap-1 p-1 bg-zinc-900 border border-zinc-800 rounded-xl mb-6 w-fit">
        <button
          onClick={() => setMode('exercise')}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            mode === 'exercise' ? 'bg-red-500 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          Exercise
        </button>
        <button
          onClick={() => setMode('template')}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            mode === 'template' ? 'bg-red-500 text-white' : 'text-zinc-400 hover:text-white'
          }`}
        >
          Template
        </button>
      </div>

      {/* Sliding panels */}
      <div className="overflow-hidden">
        <div
          className="flex w-[200%] transition-transform duration-300 ease-in-out"
          style={{ transform: mode === 'template' ? 'translateX(-50%)' : 'translateX(0%)' }}
        >
          {/* ── Exercise panel ── */}
          <div className="w-1/2 min-w-0 pr-4">
            <div className="relative mb-6" ref={dropdownRef}>
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search an exercise…"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    if (!e.target.value.trim()) { setSelected(null); setProgress(null); }
                  }}
                  onFocus={() => results.length > 0 && setShowDropdown(true)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition"
                />
                {loadingSearch && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-zinc-600 border-t-red-500 rounded-full animate-spin" />
                )}
              </div>

              {showDropdown && results.length > 0 && (
                <div className="absolute z-20 top-full mt-1 w-full bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-xl">
                  {results.slice(0, 8).map((ex) => (
                    <button
                      key={ex.id}
                      onMouseDown={() => selectExercise(ex)}
                      className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 transition text-left"
                    >
                      <span>{ex.name}</span>
                      <span className="text-xs text-zinc-600 capitalize">{ex.muscle_group}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!selected && (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
                  <Dumbbell size={24} className="text-zinc-600" />
                </div>
                <p className="text-zinc-400 font-medium">Search for an exercise above</p>
                <p className="text-zinc-600 text-sm mt-1">Your strength history will appear here</p>
              </div>
            )}

            {selected && loadingProgress && (
              <div className="flex items-center justify-center py-24">
                <div className="w-6 h-6 border-2 border-zinc-700 border-t-red-500 rounded-full animate-spin" />
              </div>
            )}

            {selected && progress && !loadingProgress && (
              <>
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <StatCard icon={Trophy} label="Personal record" value={progress.pr_weight_kg ? `${progress.pr_weight_kg} kg` : '—'} />
                  <StatCard icon={TrendingUp} label="Sessions logged" value={String(progress.total_sessions)} />
                  <StatCard icon={Layers} label="Total sets" value={String(progress.total_sets)} />
                </div>

                {chartData.length === 0 && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-10 text-center">
                    <p className="text-zinc-500 text-sm">No completed sets logged for this exercise yet.</p>
                  </div>
                )}

                {chartData.length > 0 && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                    <div className="flex items-start justify-between mb-1">
                      <h2 className="text-sm font-semibold text-white">
                        {chartMetric === 'weight' ? 'Max weight per session' : 'Total volume per session'}
                      </h2>
                      <div className="flex gap-1 p-0.5 bg-zinc-800 rounded-lg">
                        <button
                          onClick={() => setChartMetric('weight')}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${chartMetric === 'weight' ? 'bg-red-500 text-white' : 'text-zinc-400 hover:text-white'}`}
                        >
                          Weight
                        </button>
                        <button
                          onClick={() => setChartMetric('volume')}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${chartMetric === 'volume' ? 'bg-red-500 text-white' : 'text-zinc-400 hover:text-white'}`}
                        >
                          Volume
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500 mb-4">Normal & failure sets only</p>
                    <ResponsiveContainer width="100%" height={260}>
                      <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                        <CartesianGrid stroke="#27272a" vertical={false} />
                        <XAxis dataKey="date" tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#71717a', fontSize: 11 }} axisLine={false} tickLine={false} unit=" kg" />
                        <Tooltip content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          const val = Number(payload[0].value);
                          return (
                            <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs shadow-xl">
                              <p className="text-zinc-400 mb-1">{label as string}</p>
                              <p className="text-white font-semibold">
                                {chartMetric === 'volume' ? `${val} kg vol` : `${val} kg`}
                              </p>
                            </div>
                          );
                        }} />
                        <Line
                          type="monotone"
                          dataKey={chartMetric}
                          stroke="#ef4444"
                          strokeWidth={2}
                          dot={{ fill: '#ef4444', r: 3, strokeWidth: 0 }}
                          activeDot={{ r: 5, fill: '#ef4444' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>

                    <div className="mt-4 border-t border-zinc-800 pt-4 divide-y divide-zinc-800">
                      {([...progress.history].reverse().slice(0, showAllHistory ? undefined : 5)).map((h, i) => (
                        <div key={i} className="flex items-center justify-between py-2.5 text-sm">
                          <div>
                            <p className="text-white font-medium">{h.session_name}</p>
                            <p className="text-zinc-600 text-xs">{h.date}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-white font-semibold">{h.best_set_weight} kg × {h.best_set_reps}</p>
                            <p className="text-zinc-600 text-xs">{h.total_sets} sets · {Math.round(h.total_volume_kg)} kg vol</p>
                          </div>
                        </div>
                      ))}
                      {progress.history.length > 5 && (
                        <button
                          onClick={() => setShowAllHistory((v) => !v)}
                          className="w-full pt-3 text-xs text-zinc-500 hover:text-white transition text-center"
                        >
                          {showAllHistory ? 'Show less' : `Show ${progress.history.length - 5} more`}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* ── Template panel ── */}
          <div className="w-1/2 min-w-0 pl-4">
            {loadingTemplates ? (
              <div className="flex items-center justify-center py-24">
                <div className="w-6 h-6 border-2 border-zinc-700 border-t-red-500 rounded-full animate-spin" />
              </div>
            ) : templates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
                  <Layers size={24} className="text-zinc-600" />
                </div>
                <p className="text-zinc-400 font-medium">No templates yet</p>
                <p className="text-zinc-600 text-sm mt-1">Create a workout template to track progress here</p>
              </div>
            ) : (
              <>
                <div className="relative mb-6" ref={templateDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setShowTemplateDropdown((v) => !v)}
                    className="w-full flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition cursor-pointer"
                  >
                    <span className={selectedTemplate ? 'text-white' : 'text-zinc-500'}>
                      {selectedTemplate ? selectedTemplate.name : 'Select a template…'}
                    </span>
                    <ChevronDown size={16} className="text-zinc-500 shrink-0" />
                  </button>
                  {showTemplateDropdown && (
                    <div className="absolute z-20 top-full mt-1 w-full bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-xl">
                      {templates.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onMouseDown={() => {
                            setSelectedTemplate(t);
                            setTemplateProgress({});
                            setShowTemplateDropdown(false);
                          }}
                          className="w-full px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 transition text-left"
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {!selectedTemplate && (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <p className="text-zinc-500 text-sm">Select a template to see progress</p>
                  </div>
                )}

                {selectedTemplate && loadingTemplateProgress && (
                  <div className="flex items-center justify-center py-20">
                    <div className="w-6 h-6 border-2 border-zinc-700 border-t-red-500 rounded-full animate-spin" />
                  </div>
                )}

                {selectedTemplate && !loadingTemplateProgress && (
                  <>
                    <p className="text-xs text-zinc-500 mb-3">
                      {selectedTemplate.template_exercises.length} exercises
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[...selectedTemplate.template_exercises]
                        .sort((a, b) => a.order - b.order)
                        .map((te) => (
                          <TemplateExerciseCard
                            key={te.exercise.id}
                            exercise={te.exercise}
                            progress={templateProgress[te.exercise.id] ?? null}
                          />
                        ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
