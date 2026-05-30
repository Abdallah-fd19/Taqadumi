import { request } from './client';

// ── Types ──────────────────────────────────────────────────────────────────

export interface Exercise {
  id: string;
  name: string;
  muscle_group: 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'core' | 'cardio';
  equipment: 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'other';
  description: string | null;
  is_custom: boolean;
  created_by: string | null;
  created_at: string;
}

export interface WorkoutSet {
  id: string;
  set_number: number;
  set_type: 'normal' | 'warmup' | 'drop' | 'failure';
  weight_kg: string | null;
  reps: number | null;
  duration_seconds: number | null;
  distance_meters: string | null;
  rir: string | null;
  is_completed: boolean;
  created_at: string;
}

// Returned by add/update session exercise operations (includes sets)
export interface SessionExercise {
  id: string;
  exercise: Exercise;
  order: number;
  notes: string | null;
  sets: WorkoutSet[];
}

// Embedded in the session list response (no sets)
export interface SessionExerciseSlim {
  id: string;
  exercise: Exercise;
  order: number;
  notes: string | null;
}

// Returned by GET /sessions/ (list)
export interface WorkoutSession {
  id: string;
  name: string;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  session_exercises: SessionExerciseSlim[];
  total_sets: number;
  total_volume_kg: number;
  created_at: string;
  updated_at: string;
}

// Returned by GET /sessions/{id}/ (detail — full exercises + sets)
export interface WorkoutSessionDetail {
  id: string;
  name: string;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  session_exercises: SessionExercise[];
  total_sets: number;
  total_volume_kg: number;
  created_at: string;
  updated_at: string;
}

// Returned by POST/PATCH single session (no exercises or computed stats)
export interface WorkoutSessionBase {
  id: string;
  name: string;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  description: string | null;
  is_public: boolean;
  template_exercises: TemplateExercise[];
  created_at: string;
  updated_at: string;
}

export interface TemplateExercise {
  id: string;
  exercise: Exercise;
  order: number;
  target_sets: number | null;
  target_reps: number | null;
  target_weight_kg: string | null;
  notes: string | null;
}

// ── Exercises ──────────────────────────────────────────────────────────────

export async function fetchExercises(
  token: string,
  params?: { search?: string; muscle_group?: string; page?: number },
): Promise<PaginatedResponse<Exercise>> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.muscle_group) qs.set('muscle_group', params.muscle_group);
  if (params?.page && params.page > 1) qs.set('page', String(params.page));
  const query = qs.toString() ? `?${qs}` : '';
  return request(token, `/workouts/exercises/${query}`);
}

export async function createExercise(
  token: string,
  data: Pick<Exercise, 'name' | 'muscle_group' | 'equipment'> & { description?: string },
): Promise<Exercise> {
  return request(token, '/workouts/exercises/', { method: 'POST', body: JSON.stringify(data) });
}

export async function fetchExercise(token: string, exerciseId: string): Promise<Exercise> {
  return request(token, `/workouts/exercises/${exerciseId}/`);
}

export async function updateExercise(
  token: string,
  exerciseId: string,
  data: Partial<Pick<Exercise, 'name' | 'muscle_group' | 'equipment' | 'description'>>,
): Promise<Exercise> {
  return request(token, `/workouts/exercises/${exerciseId}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteExercise(token: string, exerciseId: string): Promise<void> {
  return request(token, `/workouts/exercises/${exerciseId}/`, { method: 'DELETE' });
}

// ── Sessions ───────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export async function fetchSessions(token: string, page = 1): Promise<PaginatedResponse<WorkoutSession>> {
  return request(token, `/workouts/sessions/?page=${page}`);
}

export async function createSession(
  token: string,
  data: { name?: string; started_at: string; notes?: string },
): Promise<WorkoutSessionBase> {
  return request(token, '/workouts/sessions/', { method: 'POST', body: JSON.stringify(data) });
}

export async function fetchSession(token: string, sessionId: string): Promise<WorkoutSessionDetail> {
  return request(token, `/workouts/sessions/${sessionId}/`);
}

export async function updateSession(
  token: string,
  sessionId: string,
  data: Partial<Pick<WorkoutSessionBase, 'name' | 'notes' | 'ended_at'>>,
): Promise<WorkoutSessionBase> {
  return request(token, `/workouts/sessions/${sessionId}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteSession(token: string, sessionId: string): Promise<void> {
  return request(token, `/workouts/sessions/${sessionId}/`, { method: 'DELETE' });
}

// ── Session exercises ──────────────────────────────────────────────────────

export async function addSessionExercise(
  token: string,
  sessionId: string,
  data: { exercise_id: string; order?: number; notes?: string },
): Promise<SessionExercise> {
  return request(token, `/workouts/sessions/${sessionId}/exercises/`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateSessionExercise(
  token: string,
  sessionId: string,
  exerciseId: string,
  data: Partial<Pick<SessionExercise, 'order' | 'notes'>>,
): Promise<SessionExercise> {
  return request(token, `/workouts/sessions/${sessionId}/exercises/${exerciseId}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function removeSessionExercise(
  token: string,
  sessionId: string,
  exerciseId: string,
): Promise<void> {
  return request(token, `/workouts/sessions/${sessionId}/exercises/${exerciseId}/`, {
    method: 'DELETE',
  });
}

// ── Sets ───────────────────────────────────────────────────────────────────

export async function addSet(
  token: string,
  sessionId: string,
  exerciseId: string,
  data: {
    set_number: number;
    set_type?: WorkoutSet['set_type'];
    weight_kg?: number;
    reps?: number;
    duration_seconds?: number;
    distance_meters?: number;
    rir?: number;
    is_completed?: boolean;
  },
): Promise<WorkoutSet> {
  return request(token, `/workouts/sessions/${sessionId}/exercises/${exerciseId}/sets/`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateSet(
  token: string,
  sessionId: string,
  exerciseId: string,
  setId: string,
  data: Partial<Omit<WorkoutSet, 'id' | 'created_at'>>,
): Promise<WorkoutSet> {
  return request(
    token,
    `/workouts/sessions/${sessionId}/exercises/${exerciseId}/sets/${setId}/`,
    { method: 'PATCH', body: JSON.stringify(data) },
  );
}

export async function deleteSet(
  token: string,
  sessionId: string,
  exerciseId: string,
  setId: string,
): Promise<void> {
  return request(
    token,
    `/workouts/sessions/${sessionId}/exercises/${exerciseId}/sets/${setId}/`,
    { method: 'DELETE' },
  );
}

// ── Templates ──────────────────────────────────────────────────────────────

export async function fetchTemplates(token: string): Promise<WorkoutTemplate[]> {
  return request(token, '/workouts/templates/');
}

export async function createTemplate(
  token: string,
  data: Pick<WorkoutTemplate, 'name'> & { description?: string; is_public?: boolean },
): Promise<WorkoutTemplate> {
  return request(token, '/workouts/templates/', { method: 'POST', body: JSON.stringify(data) });
}

export async function fetchTemplate(token: string, templateId: string): Promise<WorkoutTemplate> {
  return request(token, `/workouts/templates/${templateId}/`);
}

export async function updateTemplate(
  token: string,
  templateId: string,
  data: Partial<Pick<WorkoutTemplate, 'name' | 'description' | 'is_public'>>,
): Promise<WorkoutTemplate> {
  return request(token, `/workouts/templates/${templateId}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteTemplate(token: string, templateId: string): Promise<void> {
  return request(token, `/workouts/templates/${templateId}/`, { method: 'DELETE' });
}

// ── Template exercises ─────────────────────────────────────────────────────

export async function addTemplateExercise(
  token: string,
  templateId: string,
  data: {
    exercise_id: string;
    order?: number;
    target_sets?: number;
    target_reps?: number;
    target_weight_kg?: number;
    notes?: string;
  },
): Promise<TemplateExercise> {
  return request(token, `/workouts/templates/${templateId}/exercises/`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTemplateExercise(
  token: string,
  templateId: string,
  exerciseId: string,
  data: Partial<Omit<TemplateExercise, 'id' | 'exercise'>>,
): Promise<TemplateExercise> {
  return request(token, `/workouts/templates/${templateId}/exercises/${exerciseId}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function removeTemplateExercise(
  token: string,
  templateId: string,
  exerciseId: string,
): Promise<void> {
  return request(token, `/workouts/templates/${templateId}/exercises/${exerciseId}/`, {
    method: 'DELETE',
  });
}

// ── Progress ───────────────────────────────────────────────────────────────

export interface ProgressEntry {
  date: string;
  session_name: string;
  max_weight_kg: number;
  total_volume_kg: number;
  total_sets: number;
  best_set_weight: number;
  best_set_reps: number;
}

export interface ExerciseProgress {
  exercise: { id: string; name: string; muscle_group: string };
  history: ProgressEntry[];
  pr_weight_kg: number | null;
  total_sessions: number;
  total_sets: number;
}

export async function fetchProgress(token: string, exerciseId: string): Promise<ExerciseProgress> {
  return request(token, `/workouts/progress/${exerciseId}/`);
}
