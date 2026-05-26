import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { login, resendVerification } from '../../api/auth';
import { useAuthStore } from '../../stores/authStore';

export default function Login() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [unverified, setUnverified] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  function validate() {
    const errors = { email: '', password: '' };
    if (!email) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email';
    if (!password) errors.password = 'Password is required';
    else if (password.length < 8) errors.password = 'Password must be at least 8 characters';
    setFieldErrors(errors);
    return !errors.email && !errors.password;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setUnverified(false);
    setResendMessage('');
    if (!validate()) return;
    setLoading(true);
    try {
      const data = await login({ email, password });
      setAuth(data.user, data.access, data.refresh);
      navigate('/dashboard');
    } catch (err) {
      const e = err as Record<string, unknown>;
      if (e?.detail === 'email_not_verified') {
        setUnverified(true);
      } else {
        setError(typeof e?.detail === 'string' ? e.detail : 'Something went wrong');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setResendLoading(true);
    setResendMessage('');
    try {
      await resendVerification(email);
      setResendMessage('Verification email sent. Check your inbox.');
    } catch {
      setResendMessage('Failed to resend. Please try again.');
    } finally {
      setResendLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-zinc-950 flex">
      {/* Left brand panel — desktop only */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-zinc-900 to-zinc-950 border-r border-red-600">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-black text-sm">G</span>
          </div>
          <span className="text-white font-bold text-xl tracking-tight">GainTrack</span>
        </div>
        <div>
          <h1 className="text-5xl font-bold text-white leading-tight mb-5">
            Track every rep.<br />Own every gain.
          </h1>
          <p className="text-zinc-400 text-lg leading-relaxed max-w-sm">
            Log workouts, hit personal records, and watch your progress compound — one session at a time.
          </p>
        </div>
        <p className="text-zinc-700 text-sm">© 2026 GainTrack</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-10 lg:hidden">
            <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-black text-sm">G</span>
            </div>
            <span className="text-white font-bold text-xl tracking-tight">GainTrack</span>
          </div>

          <h2 className="text-2xl font-bold text-white mb-1">Welcome back</h2>
          <p className="text-zinc-400 text-sm mb-8">Sign in to continue to your dashboard</p>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full bg-zinc-800 border text-white rounded-lg px-4 py-3 text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition ${fieldErrors.email ? 'border-red-500' : 'border-zinc-700'}`}
              />
              {fieldErrors.email && <p className="text-red-400 text-xs mt-1.5">{fieldErrors.email}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="text-sm font-medium text-zinc-300">Password</label>
                <Link to="/forgot-password" className="text-xs text-zinc-500 hover:text-zinc-300 transition">Forgot password?</Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full bg-zinc-800 border text-white rounded-lg px-4 py-3 pr-11 text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition ${fieldErrors.password ? 'border-red-500' : 'border-zinc-700'}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition cursor-pointer"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && <p className="text-red-400 text-xs mt-1.5">{fieldErrors.password}</p>}
            </div>

            {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}

            {unverified && (
              <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/20 px-4 py-3 space-y-2">
                <p className="text-yellow-400 text-sm font-medium">Email not verified</p>
                <p className="text-yellow-400/80 text-xs">Check your inbox for the verification link.</p>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendLoading}
                  className="text-xs font-medium text-yellow-400 hover:text-yellow-300 underline underline-offset-2 disabled:opacity-50 transition"
                >
                  {resendLoading ? 'Sending…' : 'Resend verification email'}
                </button>
                {resendMessage && <p className="text-xs text-zinc-400">{resendMessage}</p>}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-500 hover:bg-red-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg px-4 py-3 text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="text-zinc-500 text-sm text-center mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-red-500 hover:text-red-400 font-medium transition">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
