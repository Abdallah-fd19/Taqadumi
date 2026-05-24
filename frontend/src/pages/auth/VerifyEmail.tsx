import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { verifyEmail } from '../../api/auth';
import { useAuthStore } from '../../stores/authStore';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const hasRun = useRef(false);

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const token = searchParams.get('token');
    if (!token) {
      setErrorMessage('No verification token found in the link.');
      setStatus('error');
      return;
    }

    (async () => {
      try {
        const data = await verifyEmail(token);
        setAuth(data.user, data.access, data.refresh);
        setStatus('success');
        setTimeout(() => navigate('/dashboard'), 2000);
      } catch (err) {
        const e = err as Record<string, unknown>;
        setErrorMessage(typeof e?.detail === 'string' ? e.detail : 'Verification failed.');
        setStatus('error');
      }
    })();
  }, []);

  return (
    <div className="min-h-dvh bg-zinc-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md text-center">
        <div className="flex items-center gap-2.5 justify-center mb-12">
          <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-black text-sm">G</span>
          </div>
          <span className="text-white font-bold text-xl tracking-tight">GainTrack</span>
        </div>

        {status === 'loading' && (
          <>
            <Loader2 size={36} className="animate-spin text-red-500 mx-auto mb-4" />
            <p className="text-white font-semibold text-lg mb-1">Verifying your email…</p>
            <p className="text-zinc-500 text-sm">Just a moment.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle size={36} className="text-emerald-500 mx-auto mb-4" />
            <p className="text-white font-semibold text-lg mb-1">Email verified!</p>
            <p className="text-zinc-500 text-sm">Redirecting you to the dashboard…</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle size={36} className="text-red-500 mx-auto mb-4" />
            <p className="text-white font-semibold text-lg mb-1">Verification failed</p>
            <p className="text-zinc-500 text-sm mb-6">{errorMessage}</p>
            <Link
              to="/login"
              className="inline-block bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg px-6 py-2.5 text-sm transition"
            >
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
