import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { ToastProvider } from './components/ui/Toast';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyEmail from './pages/auth/VerifyEmail';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/dashboard/Dashboard';
import Workouts from './pages/workout/Workouts';
import WorkoutLogger from './pages/workout/WorkoutLogger';
import WorkoutDetail from './pages/workout/WorkoutDetail';
import TemplateBuilder from './pages/workout/TemplateBuilder';
import Templates from './pages/workout/Templates';
import ExerciseLibrary from './pages/exercises/ExerciseLibrary';
import Profile from './pages/profile/Profile';
import Progress from './pages/workout/Progress';

export default function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <ToastProvider>
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />}
        />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/workouts" element={<Workouts />} />
            <Route path="/workouts/new" element={<WorkoutLogger />} />
            <Route path="/workouts/templates" element={<Templates />} />
            <Route path="/workouts/templates/new" element={<TemplateBuilder />} />
            <Route path="/workouts/:id" element={<WorkoutDetail />} />
            <Route path="/exercises" element={<ExerciseLibrary />} />
            <Route path="/workouts/progress" element={<Progress />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Route>

        <Route
          path="*"
          element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />}
        />
      </Routes>
    </BrowserRouter>
    </ToastProvider>
  );
}
