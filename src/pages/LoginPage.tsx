import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { OFFICIAL_LOGO_URL, PAGE_HERO_SLIDES } from '../data/seedCatalog.ts';
import { apiFetch } from '../services/firestoreService.ts';

interface AuthStatusResponse {
  defaultUsername: string;
  passwordConfigured: boolean;
  needsSetup: boolean;
}

export function LoginPage() {
  const {
    account,
    signInWithGoogle,
    signInWithDefaultCredentials,
    setupDefaultAdminPassword,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('nattonskillxjunior@gmail.com');
  const [password, setPassword] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void apiFetch<AuthStatusResponse>('/api/auth/status')
      .then((res) => {
        if (res.defaultUsername) {
          setUsername(res.defaultUsername);
        }
        setNeedsSetup(res.needsSetup);
      })
      .catch(() => {})
      .finally(() => setStatusLoaded(true));
  }, []);

  useEffect(() => {
    if (account && (account.role === 'super_admin' || account.role === 'admin')) {
      navigate('/admin', { replace: true });
    }
  }, [account, navigate]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (needsSetup) {
        await setupDefaultAdminPassword(username, password);
      } else {
        await signInWithDefaultCredentials(username, password);
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (msg.toLowerCase().includes('first-run password setup')) {
        setNeedsSetup(true);
      }
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      const acct = await signInWithGoogle();
      if (acct) {
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (msg.includes('auth/unauthorized-domain')) {
        setError(
          `This domain (${window.location.hostname}) is not yet authorized in Firebase Auth. Add it in Firebase Console -> Authentication -> Settings -> Authorized domains, or sign in with the email and password form above.`,
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFF]">
      <PageHeroCarousel
        eyebrow="Operations Access"
        title="Authorized Admin Console"
        subtitle="Restricted access for Super Admin and the authorized NATTON SkillX Junior operator account."
        slides={PAGE_HERO_SLIDES.login}
        initialSlideIndex={0}
      />
      <div className="py-12 px-4">
        <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
          <div className="text-center mb-6">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="NATTON SkillX Junior"
              className="h-16 sm:h-20 w-auto mx-auto mb-4 object-contain"
              referrerPolicy="no-referrer"
            />
            <h2 className="text-2xl font-bold text-[#101641] font-['Fredoka',sans-serif]">
              Authorized Admin Login
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Sign in with default credentials or your authorized Google account.
            </p>
          </div>

        {account ? (
          <div className="space-y-4 text-center">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
              Signed in as <strong>{account.displayName}</strong> ({account.role.replace('_', ' ')})
            </div>
            <div className="flex gap-3">
              <Link
                to="/admin"
                className="flex-1 py-2.5 rounded-xl bg-[#086A9D] text-white text-sm font-semibold"
              >
                Open Admin Console
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {statusLoaded && needsSetup && (
              <div className="p-3.5 rounded-2xl bg-[#F8FAFF] border border-[#35C5E6]/50 text-xs text-slate-700 flex items-start gap-2.5">
                <KeyRound className="w-4 h-4 text-[#086A9D] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#101641]">First-Run Password Setup:</strong> Enter your authorized account password below (min 8 characters) to initialize access for <span className="font-mono">{username}</span>.
                </div>
              </div>
            )}

            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Default Login Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#101641]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {needsSetup ? 'Set Initial Password' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={needsSetup ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-[#101641]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 px-5 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>
                  {busy
                    ? 'Verifying...'
                    : needsSetup
                      ? 'Set Password & Sign In'
                      : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Or Sign In With Google
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-5 rounded-xl border border-slate-300 hover:border-[#101641] text-[#101641] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4 text-[#086A9D]" />
              <span>Sign in with Google</span>
            </button>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {error}
              </div>
            )}

            <p className="text-[11px] text-slate-500 text-center leading-relaxed pt-2 border-t border-slate-100">
              Parent, guardian, and student logins are disabled. Parents and schools can submit{' '}
              <Link to="/admission" className="text-[#086A9D] underline">online admissions</Link>,{' '}
              <Link to="/book-demo" className="text-[#086A9D] underline">free demo bookings</Link>, and{' '}
              <Link to="/contact" className="text-[#086A9D] underline">enquiries</Link> directly without signing in.
            </p>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
