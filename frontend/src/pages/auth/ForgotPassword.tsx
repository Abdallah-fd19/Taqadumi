import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { requestPasswordReset } from '../../api/auth';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  function validate() {
    if (!email) { setEmailError('Email is required'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEmailError('Enter a valid email'); return false; }
    setEmailError('');
    return true;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await requestPasswordReset(email);
    } catch {
      // swallow — always show the same success message to avoid leaking whether email exists
    } finally {
      setLoading(false);
      setSent(true);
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

        <h2 className="text-2xl font-bold text-white mb-1">Forgot your password?</h2>
        <p className="text-zinc-400 text-sm mb-8">
          Enter your email and we'll send you a reset link.
        </p>

        {sent ? (
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 px-5 py-6 space-y-3">
            <p className="text-white font-semibold">Check your inbox</p>
            <p className="text-zinc-400 text-sm">
              If <span className="text-zinc-200">{email}</span> is registered, a reset link has been sent. It expires in 1 hour.
            </p>
            <Link to="/login" className="block text-sm text-red-500 hover:text-red-400 font-medium transition mt-2">
              Back to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full bg-zinc-800 border text-white rounded-lg px-4 py-3 text-sm placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition ${emailError ? 'border-red-500' : 'border-zinc-700'}`}
              />
              {emailError && <p className="text-red-400 text-xs mt-1.5">{emailError}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-500 hover:bg-red-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-lg px-4 py-3 text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Sending…' : 'Send reset link'}
            </button>

            <p className="text-zinc-500 text-sm text-center">
              <Link to="/login" className="text-red-500 hover:text-red-400 font-medium transition">Back to sign in</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
