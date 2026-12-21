import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GraduationCap, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { OFFICIAL_LOGO_URL, PAGE_HERO_SLIDES } from '../data/seedCatalog.ts';
import { apiFetch } from '../services/firestoreService.ts';

interface TeacherAuthStatusResponse {
  defaultUsername: string;
  passwordConfigured: boolean;
  needsSetup: boolean;
}

export function TeacherLoginPage() {
  const {
    account,
    signInTeacherWithGoogle,
    signInAsTeacher,
    setupTeacherPassword,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('nattonteacher@gmail.com');
  const [password, setPassword] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void apiFetch<TeacherAuthStatusResponse>('/api/auth/teacher-status')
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
    if (account && (account.role === 'teacher' || account.role === 'admin' || account.role === 'super_admin')) {
      navigate('/portal/teacher', { replace: true });
    }
  }, [account, navigate]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (needsSetup) {
        await setupTeacherPassword(username, password);
      } else {
        await signInAsTeacher(username, password);
      }
      navigate('/portal/teacher', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in to Teacher Portal.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      const acct = await signInTeacherWithGoogle();
      if (acct) {
        navigate('/portal/teacher', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFF]">
      <PageHeroCarousel
        eyebrow="Educator Workspace"
        title="Teacher Portal Login"
        subtitle="Dedicated sign-in for NATTON SkillX Junior mentors and faculty to manage classes, attendance, assignments, quizzes, and certificates."
        slides={PAGE_HERO_SLIDES.teacherLogin}
        initialSlideIndex={0}
      />

      <div className="py-12 px-4 sm:px-6">
        <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center mb-4">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="NATTON SkillX Junior"
                className="h-14 sm:h-16 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F47B20] mb-1">
              <GraduationCap className="w-4 h-4" />
              <span>Faculty &amp; Mentor Access</span>
            </div>
            <h2 className="text-2xl font-bold text-[#101641] font-['Fredoka',sans-serif]">
              Sign In to Teacher Portal
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Use your invited faculty Google account or authorized Teacher Portal credentials.
            </p>
          </div>

          {account ? (
            <div className="space-y-4 text-center">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                Signed in as <strong>{account.displayName}</strong> ({account.role.replace('_', ' ')})
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  to="/portal/teacher"
                  className="flex-1 py-3 px-4 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold text-center"
                >
                  Open Teacher Portal
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="px-4 py-3 rounded-xl border border-slate-300 text-sm font-semibold"
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {statusLoaded && needsSetup && (
                <div className="p-3.5 rounded-2xl bg-[#FFFBF2] border border-amber-200 text-xs text-slate-700 flex items-start gap-2.5">
                  <KeyRound className="w-4 h-4 text-[#F47B20] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#101641]">First-Run Faculty Setup:</strong> Set a password (min 8 characters) to activate local faculty sign-in for <span className="font-mono">{username}</span>.
                  </div>
                </div>
              )}

              <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Faculty Email / Username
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
                    {needsSetup ? 'Set Initial Faculty Password' : 'Password'}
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
                  className="w-full py-3.5 px-5 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <span>
                    {busy
                      ? 'Verifying...'
                      : needsSetup
                        ? 'Set Faculty Password & Sign In'
                        : 'Sign In to Teacher Portal'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Or Invited Faculty Google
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
                <span>Sign in with Invited Google Account</span>
              </button>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="text-[11px] text-slate-500 text-center leading-relaxed pt-3 border-t border-slate-100 space-y-1.5">
                <p>
                  Looking for Operations Console?{' '}
                  <Link to="/login" className="text-[#086A9D] font-semibold underline">
                    Go to Admin Login
                  </Link>
                </p>
                <p>
                  Parent and guardian logins remain disabled. Families may book demos or apply via{' '}
                  <Link to="/admission" className="text-[#086A9D] underline">
                    Online Admission
                  </Link>.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
