import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import { register } from '../../api/auth';

interface FieldErrors {
  email?: string;
  username?: string;
  password?: string;
  general?: string;
}

export default function Register() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const passwordCriteria = [
    { label: '8+ Char', met: password.length >= 8 },
    { label: 'Uppercase', met: /[A-Z]/.test(password) },
    { label: 'Symbol', met: /[^a-zA-Z0-9]/.test(password) },
    { label: 'Number', met: /[0-9]/.test(password) },
  ];
  const metCount = passwordCriteria.filter((c) => c.met).length;
  const strengthBar = metCount <= 1 ? 'bg-red-500' : metCount <= 3 ? 'bg-yellow-400' : 'bg-green-500';
  const strengthLabel = metCount <= 1 ? 'text-red-400' : metCount <= 3 ? 'text-yellow-400' : 'text-green-400';

  function validate() {
    const next: FieldErrors = {};
    if (!email) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a valid email';

    if (!username) next.username = 'Username is required';
    else if (username.length < 3) next.username = 'Username must be at least 3 characters';
    else if (/\s/.test(username)) next.username = 'Username cannot contain spaces';

    if (!password) next.password = 'Password is required';
    else if (password.length < 8) next.password = 'Password must be at least 8 characters';
    else if (password !== confirmPassword) next.password = 'Passwords do not match';

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});
    if (!validate()) return;
    setLoading(true);
    try {
      await register({ email, username, password });
      setSubmitted(true);
    } catch (err) {
      if (err && typeof err === 'object') {
        const apiErrors = err as Record<string, string[]>;
        setErrors({
          email: apiErrors.email?.[0],
          username: apiErrors.username?.[0],
          password: apiErrors.password?.[0],
          general: Array.isArray(apiErrors.detail) ? apiErrors.detail[0] : apiErrors.detail as unknown as string,
        });
      } else {
        setErrors({ general: 'Something went wrong' });
      }
    } finally {
      setLoading(false);
    }
  }

  const brandPanel = (
    <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-zinc-900 to-zinc-950 border-r border-red-600">
      <div className="flex items-center gap-2.5">
        <img src="/Taqadumi.png" alt="Taqadumi" className="w-8 h-8 rounded-lg object-contain" />
        <span className="text-white font-bold text-xl tracking-tight">Taqadumi</span>
      </div>
      <div>
        <h1 className="text-5xl font-bold text-white leading-tight mb-5">
          Your gains start<br />here.
        </h1>
        <p className="text-zinc-400 text-lg leading-relaxed max-w-sm">
          Log workouts, hit personal records, and watch your strength grow — one session at a time.
        </p>
      </div>
      <p className="text-zinc-700 text-sm">© 2026 Taqadumi</p>
    </div>
  );

  if (submitted) {
    return (
      <div className="min-h-dvh bg-zinc-950 flex">
        {brandPanel}
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md text-center">
            <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Mail size={28} className="text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Check your email</h2>
            <p className="text-zinc-400 text-sm mb-2">
              We sent a verification link to
            </p>
            <p className="text-white font-medium mb-6">{email}</p>
            <p className="text-zinc-500 text-sm">
              Click the link in the email to activate your account. If you don't see it, check your spam folder.
            </p>
            <p className="text-zinc-600 text-sm mt-8">
              Already verified?{' '}
              <Link to="/login" className="text-red-500 hover:text-red-400 font-medium transition">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-zinc-950 flex">
      {brandPanel}

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2.5 mb-10 lg:hidden">
            <img src="/Taqadumi.png" alt="Taqadumi" className="w-8 h-8 rounded-lg object-contain" />
            <span className="text-white font-bold text-xl tracking-tight">Taqadumi</span>
          </div>

          <h2 className="text-2xl font-bold text-white mb-1">Create your account</h2>
          <p className="text-zinc-400 text-sm mb-8">Start tracking your progress today</p>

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
                className={`w-full bg-zinc-800 border text-white rounded-lg px-4 py-3 text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition ${errors.email ? 'border-red-500' : 'border-zinc-700'}`}
              />
              {errors.email && <p className="text-red-400 text-xs mt-1.5">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="username" className="block text-sm font-medium text-zinc-300 mb-1.5">Username</label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="johndoe"
                className={`w-full bg-zinc-800 border text-white rounded-lg px-4 py-3 text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition ${errors.username ? 'border-red-500' : 'border-zinc-700'}`}
              />
              {errors.username && <p className="text-red-400 text-xs mt-1.5">{errors.username}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-zinc-300 mb-1.5">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full bg-zinc-800 border text-white rounded-lg px-4 py-3 pr-11 text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition ${errors.password ? 'border-red-500' : 'border-zinc-700'}`}
                />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition cursor-pointer">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1.5">{errors.password}</p>}
            </div>
            {password.length > 0 &&
            <div className='flex gap-x-4 pt-5'>
              {passwordCriteria.map(({ label, met }) => (
              <div key={label} className={`h-1.5 w-full relative rounded transition-colors ${met ? strengthBar : 'bg-gray-700/60'}`}>
                <span className={`absolute -top-6 left-0 text-xs transition-colors ${met ? strengthLabel : 'text-gray-500'}`}>
                  {label}
                </span>
              </div>
              ))}
            </div>
            }
            <div>
              <label htmlFor="confirm-password" className="block text-sm font-medium text-zinc-300 mb-1.5">Confirm password</label>
              <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-lg px-4 py-3 pr-11 text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition"
                />
                <button type="button" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition cursor-pointer">
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {errors.general && <p role="alert" className="text-red-400 text-sm">{errors.general}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-500 hover:bg-red-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg px-4 py-3 text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-zinc-500 text-sm text-center mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-red-500 hover:text-red-400 font-medium transition">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
