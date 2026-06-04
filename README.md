# 💪 Taqadumi (تقدّمي)

A full-stack fitness tracking web application that lets users log workouts, track exercise progress over time, and build reusable workout templates. Built with Django REST Framework and React.

**Live:** [taqadumi.com](https://taqadumi.com)

---

## Tech Stack

### Backend
- **Python 3.12** / **Django 6.0** / **Django REST Framework**
- **PostgreSQL** — primary database
- **SimpleJWT** — access + refresh token authentication
- **Resend** — transactional emails (verification, password reset)
- **Gunicorn** — WSGI server
- **WhiteNoise** — static file serving
- **Railway** — deployment

### Frontend
- **React 19** / **TypeScript** / **Vite**
- **Tailwind CSS v4** — styling
- **Zustand** — state management with persist middleware
- **Recharts** — data visualization (radar charts, line charts)
- **React Router v7** — client-side routing with protected routes
- **Motion** — UI animations
- **React Day Picker** — workout calendar
- **Lucide React** — icons
- **Vercel** — deployment

---

## Features

### Authentication & Security
- Email/password registration with **email verification** (24-hour token expiry)
- **Password reset** flow with secure token links (1-hour expiry)
- JWT authentication with **automatic token refresh** — the API client intercepts 401 responses, refreshes the token, and retries the original request seamlessly
- **Rate limiting** on authentication and email endpoints (custom `EmailThrottle` at 5 requests/hour)
- Production security headers: HSTS, SSL redirect, secure cookies

### Exercise Library
- **873 pre-seeded exercises** loaded via Django fixtures, covering 7 muscle groups (chest, back, shoulders, arms, legs, core, cardio) and 6 equipment types (barbell, dumbbell, machine, cable, bodyweight, other)
- Search exercises by name and filter by muscle group
- Create, edit, and delete **custom exercises** scoped to the authenticated user
- Paginated results (8 per page)

### Workout Sessions
- **Live workout logger** with a real-time elapsed timer
- Add exercises to a session, then log individual sets with weight (kg), reps, duration, distance, and RIR (reps in reserve)
- **4 set types** supported: normal, warm-up, drop set, and to-failure
- Mark sets as completed during the session
- Animated **completion screen** with workout summary stats (fireworks animation)
- View detailed workout history with total volume and set breakdowns

### Workout Templates
- Create **reusable workout templates** with target exercises, sets, reps, and weight
- **Start a session from a template** — pre-populates exercises so you can begin logging immediately
- Quick-start templates accessible directly from the dashboard

### Progress Tracking
- **Per-exercise progress view** — select any exercise and view its history across all sessions
- Tracks **personal records** (PR), total volume per session, total sets, and best set (weight × reps)
- **Line charts** for max weight and total volume over time
- Session history table with expandable rows
- **Template-based progress** — select a template and see progress cards for every exercise in it, each with a mini sparkline chart

### Dashboard
- Personalized greeting with weekly stats: total workouts, sessions this week, weekly volume (kg), and average session duration
- **Muscle group freshness radar chart** — shows how recently each muscle group was trained (recovering → healing → rested → untrained)
- **Workout calendar** with a weekly dot view and a monthly calendar view (days with workouts are marked with a green checkmark)
- Quick-start section showing your templates with a one-tap "Start" button

### User Profile
- Editable profile: display name, bio, avatar, height, weight, date of birth, gender
- Public/private profile toggle

---

## Database Schema

The app uses **6 models** in the `workouts` app + **3 models** in the `users` app, all with UUID primary keys.

```
User (AbstractUser)
├── email (unique, used as USERNAME_FIELD)
├── email_verified
├── Profile (OneToOne)
│   ├── display_name, bio, avatar
│   ├── height_cm, weight_kg, date_of_birth, gender
│   └── is_public
├── EmailVerificationToken (OneToOne, 24h expiry)
└── PasswordResetToken (OneToOne, 1h expiry)

Exercise
├── name, muscle_group, equipment, description
├── is_custom (False = seeded, True = user-created)
└── created_by → User (nullable)

WorkoutSession
├── user → User
├── name, notes, started_at, ended_at
└── WorkoutSessionExercise (ordered, unique per session)
    ├── exercise → Exercise (PROTECT)
    ├── order, notes
    └── Set (ordered by set_number)
        ├── set_type (normal | warmup | drop | failure)
        ├── weight_kg, reps, duration_seconds, distance_meters
        ├── rir, is_completed
        └── set_number

WorkoutTemplate
├── user → User
├── name, description, is_public
└── WorkoutTemplateExercise (ordered)
    ├── exercise → Exercise (PROTECT)
    ├── order, notes
    └── target_sets, target_reps, target_weight_kg
```

Database indexes are defined on frequently queried fields (`muscle_group`, `created_by + is_custom`, `user + started_at`, `user + is_public`), and `unique_together` constraints prevent duplicate exercises within a session or template.

---

## API Endpoints

### Authentication — `/users/`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/users/register/` | Register a new account (triggers verification email) |
| POST | `/users/login/` | Login with email + password → returns JWT tokens |
| POST | `/users/token/refresh/` | Refresh an expired access token |
| GET | `/users/verify-email/?token=` | Verify email address |
| POST | `/users/resend-verification/` | Resend verification email |
| POST | `/users/password-reset/` | Request a password reset link |
| POST | `/users/password-reset/confirm/` | Set a new password with reset token |
| GET / PATCH | `/users/me/` | Get or update the authenticated user's profile |

### Workouts — `/workouts/`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET / POST | `/workouts/exercises/` | List (search, filter, paginated) or create exercises |
| GET / PATCH / DELETE | `/workouts/exercises/:id/` | Retrieve, update, or delete an exercise |
| GET / POST | `/workouts/sessions/` | List sessions (paginated) or create a new session |
| GET / PATCH / DELETE | `/workouts/sessions/:id/` | Retrieve, update, or delete a session |
| POST | `/workouts/sessions/:id/exercises/` | Add an exercise to a session |
| PATCH / DELETE | `/workouts/sessions/:id/exercises/:id/` | Update or remove a session exercise |
| POST | `/workouts/sessions/:id/exercises/:id/sets/` | Add a set to a session exercise |
| PATCH / DELETE | `/workouts/sessions/:id/exercises/:id/sets/:id/` | Update or delete a set |
| GET / POST | `/workouts/templates/` | List or create workout templates |
| GET / PATCH / DELETE | `/workouts/templates/:id/` | Retrieve, update, or delete a template |
| POST | `/workouts/templates/:id/exercises/` | Add an exercise to a template |
| PATCH / DELETE | `/workouts/templates/:id/exercises/:id/` | Update or remove a template exercise |
| GET | `/workouts/progress/:exercise_id/` | Get per-exercise progress (PR, volume, history) |

All workout endpoints require authentication. Queries are optimized with `prefetch_related` and `select_related` to avoid N+1 problems.

---

## Project Structure

```
Taqadumi/
├── backend/
│   ├── config/              # Django project settings, URLs, WSGI
│   │   ├── settings.py      # DB, JWT, CORS, throttling, security config
│   │   └── urls.py          # Root URL routing
│   ├── users/               # Auth app
│   │   ├── models.py        # User, Profile, EmailVerificationToken, PasswordResetToken
│   │   ├── views.py         # Login, Register, VerifyEmail, PasswordReset, Me
│   │   ├── serializers.py   # RegisterSerializer, UserSerializer, ProfileSerializer
│   │   └── utils.py         # Resend email helpers
│   ├── workouts/            # Core workout app
│   │   ├── models.py        # Exercise, WorkoutSession, Set, WorkoutTemplate, etc.
│   │   ├── views.py         # All workout CRUD + ExerciseProgressView
│   │   ├── serializers.py   # Nested serializers with computed stats
│   │   └── fixtures/        # exercises.json (873 seeded exercises)
│   ├── scripts/             # Data transformation scripts
│   ├── Procfile             # Railway deployment command
│   ├── requirements.txt
│   └── runtime.txt          # Python 3.12
│
└── frontend/
    ├── src/
    │   ├── api/             # Typed API client with auto token refresh
    │   │   ├── client.ts    # Fetch wrapper with 401 interceptor
    │   │   └── workouts.ts  # All API functions + TypeScript interfaces
    │   ├── stores/          # Zustand auth store with persist
    │   ├── pages/
    │   │   ├── auth/        # Login, Register, VerifyEmail, ForgotPassword, ResetPassword
    │   │   ├── dashboard/   # Dashboard with stats, radar chart, calendar
    │   │   ├── workout/     # Workouts, WorkoutLogger, WorkoutDetail, Templates, Progress
    │   │   ├── exercises/   # ExerciseLibrary with search + filter
    │   │   └── profile/     # User profile editor
    │   ├── components/
    │   │   ├── layout/      # AppLayout, Sidebar, BottomNav, ProtectedRoute
    │   │   ├── ui/          # Calendar, Toast, ConfirmDialog, Button, Card
    │   │   └── animate-ui/  # Animated icons and backgrounds (fireworks)
    │   └── hooks/           # Custom hooks (useIsInView)
    ├── vercel.json          # SPA rewrite config
    ├── package.json
    └── vite.config.ts
```

---

## Getting Started

### Prerequisites

- Python 3.12+
- Node.js 18+
- PostgreSQL

### Backend Setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create a .env file
cat > .env << 'EOF'
SECRET_KEY=your-secret-key
DEBUG=True
DB_NAME=taqadumi
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432
FRONTEND_URL=http://localhost:5173
# Optional: add RESEND_API_KEY for email functionality
EOF

# Create the database
createdb taqadumi

# Run migrations
python manage.py migrate

# Seed the exercise library (873 exercises)
python manage.py loaddata workouts/fixtures/exercises.json

# Start the development server
python manage.py runserver
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create a .env file
echo "VITE_API_URL=http://localhost:8000" > .env

# Start the development server
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Environment Variables

### Backend

| Variable | Description | Default |
|----------|-------------|---------|
| `SECRET_KEY` | Django secret key | dev-only fallback |
| `DEBUG` | Debug mode | `False` |
| `ALLOWED_HOSTS` | Comma-separated hosts | `localhost,127.0.0.1` |
| `DATABASE_URL` | Production database URL (overrides DB_* vars) | — |
| `DB_NAME` | Database name | `gaintrack` |
| `DB_USER` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | — |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `5432` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated frontend origins | `http://localhost:5173` |
| `FRONTEND_URL` | Frontend URL (used in email links) | `http://localhost:5173` |
| `RESEND_API_KEY` | Resend API key for transactional emails | — |

### Frontend

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:8000` |

---

## Deployment

### Backend (Railway)

The backend deploys via the `Procfile`:

```
web: python manage.py collectstatic --noinput && python manage.py migrate && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --threads 2 --timeout 60
```

Set `DATABASE_URL`, `SECRET_KEY`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, and `RESEND_API_KEY` as environment variables in Railway.

### Frontend (Vercel)

The frontend deploys as a standard Vite app with SPA rewrites configured in `vercel.json`. Set `VITE_API_URL` to point to the Railway backend URL.
