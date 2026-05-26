import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { confirmPasswordReset } from '../../api/auth';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate() {
    const errors = { password: '', confirm: '' };
    if (!password) errors.password = 'Password is required';
    else if (password.length < 8) errors.password = 'Password must be at least 8 characters';
    if (!confirm) errors.confirm = 'Please confirm your password';
    else if (password !== confirm) errors.confirm = 'Passwords do not match';
    setFieldErrors(errors);
    return !errors.password && !errors.confirm;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (!token) { setError('Invalid reset link. Please request a new one.'); return; }
    if (!validate()) return;
    setLoading(true);
    try {
      await confirmPasswordReset(token, password);
      navigate('/login', { state: { passwordReset: true } });
    } catch (err) {
      const e = err as Record<string, unknown>;
      setError(typeof e?.detail === 'string' ? e.detail : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-zinc-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 mb-10">
          <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-black text-sm">G</span>
          </div>
          <span className="text-white font-bold text-xl tracking-tight">GainTrack</span>
        </div>

        <h2 className="text-2xl font-bold text-white mb-1">Set a new password</h2>
        <p className="text-zinc-400 text-sm mb-8">Choose a strong password for your account.</p>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-zinc-300 mb-1.5">New password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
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

          <div>
            <label htmlFor="confirm" className="block text-sm font-medium text-zinc-300 mb-1.5">Confirm password</label>
            <input
              id="confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              className={`w-full bg-zinc-800 border text-white rounded-lg px-4 py-3 text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition ${fieldErrors.confirm ? 'border-red-500' : 'border-zinc-700'}`}
            />
            {fieldErrors.confirm && <p className="text-red-400 text-xs mt-1.5">{fieldErrors.confirm}</p>}
          </div>

          {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-500 hover:bg-red-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg px-4 py-3 text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            {loading ? 'Updating…' : 'Update password'}
          </button>

          <p className="text-zinc-500 text-sm text-center">
            <Link to="/login" className="text-red-500 hover:text-red-400 font-medium transition">Back to sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
