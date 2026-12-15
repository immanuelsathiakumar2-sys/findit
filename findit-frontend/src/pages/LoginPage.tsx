import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  LineChart,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Store,
  Sun,
  User,
} from 'lucide-react';
import Logo from '../components/Logo';
import { StoreBadge } from '../components/ui';
import { STORE_LIST } from '../data/stores';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { cx } from '../lib/format';
import { ROUTES } from '../lib/route';
import { LIVE } from '../lib/api';
import type { AuthMode } from '../types';


export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signIn, signOut } = useAuth();
  const { resolved, setMode: setTheme } = useTheme();
  const isDark = resolved === 'dark';

  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;
  const destination = from && from !== ROUTES.login ? from : ROUTES.home;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setResetSent(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setResetSent(false);

    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      await signIn({ mode, name, email, password, remember });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = () => {
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter your email address first so we know where to send the reset link.');
      return;
    }
    setResetSent(true);
  };

  const highlights = [
    {
      Icon: Store,
      title: 'Live store comparison',
      body: 'Compare verified prices across Amazon, Flipkart, Croma, Best Buy, and Walmart in one view.',
      dot: 'bg-[#8CA4C4]',
    },
    {
      Icon: LineChart,
      title: '90-day price history',
      body: 'See price plateaus, historical lows, and AI review verdicts before checking out.',
      dot: 'bg-accent',
    },
    {
      Icon: BellRing,
      title: 'Instant drop alerts',
      body: 'Set your target price and keep wishlists and alerts synced to your account.',
      dot: 'bg-success',
    },
  ];

  return (
    <main className="relative isolate flex min-h-screen flex-1 items-center overflow-hidden bg-bg px-4 py-12 sm:py-16 lg:px-6">
      <button
        type="button"
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink-muted shadow-card transition hover:border-ink/30 hover:text-ink sm:right-6 sm:top-6"
      >
        {isDark ? <Sun size={16} strokeWidth={1.7} /> : <Moon size={16} strokeWidth={1.7} />}
      </button>

      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-[480px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,176,65,0.14)_0%,rgba(110,133,163,0.12)_48%,transparent_72%)] blur-[90px]"
      />

      <div className="mx-auto grid w-full max-w-[1060px] items-stretch gap-6 lg:grid-cols-[1.05fr_1fr]">
        {/* Left Bento Showcase Card */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-navy p-7 text-ink shadow-card dark:border-white/10 dark:text-white sm:p-9">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(245,176,65,0.32)_0%,rgba(255,106,31,0.12)_45%,transparent_72%)] blur-2xl"
          />

          <div className="relative z-10">
            <Logo size={36} onDark={isDark} wordClass={isDark ? 'text-white' : 'text-ink'} />
            <p className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/85 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-ink-muted dark:border-white/10 dark:bg-white/[0.05] dark:text-white/70">
              <Sparkles size={12} className="text-accent" />
              FindIt Access
            </p>
            <h1 className="mt-4 text-3xl font-light leading-tight tracking-tight sm:text-4xl">
              Track prices. <b className="font-semibold">Never overpay.</b>
            </h1>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink-muted dark:text-white/60">
              Sign in or create an account to unlock live store comparisons, 90-day price history, and instant drop alerts.
            </p>
          </div>

          <ul className="relative z-10 mt-8 space-y-3">
            {highlights.map(({ Icon, title, body, dot }) => (
              <li
                key={title}
                className="flex items-start gap-3.5 rounded-2xl border border-border bg-surface/90 p-3.5 dark:border-white/10 dark:bg-[#121318]/90"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2 text-ink dark:border-white/10 dark:bg-white/[0.05] dark:text-white">
                  <Icon size={17} strokeWidth={1.6} />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink dark:text-white">
                    <span className={cx('h-1.5 w-1.5 rounded-full', dot)} />
                    {title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted dark:text-white/55">{body}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="relative z-10 mt-8 flex flex-wrap items-center gap-2 border-t border-border pt-5 text-xs text-ink-subtle dark:border-white/10 dark:text-white/50">
            <span>Comparing</span>
            {STORE_LIST.map((s) => (
              <StoreBadge key={s.id} id={s.id} size="xs" />
            ))}
          </div>
        </section>

        {/* Right Auth Form Card */}
        <section className="flex flex-col justify-center rounded-3xl border border-border bg-surface p-7 shadow-pop sm:p-9">
          {user ? (
            <div className="space-y-5 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-success/30 bg-success/10 text-success">
                <CheckCircle2 size={28} />
              </span>
              <div>
                <h2 className="text-2xl font-light tracking-tight text-ink">
                  Signed in as <b className="font-semibold">{user.name}</b>
                </h2>
                <p className="mt-1 text-sm text-ink-muted">{user.email}</p>
              </div>
              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
                <Link to={ROUTES.home} className="btn-primary px-6">
                  Continue to Home
                  <ArrowRight size={15} />
                </Link>
                <button type="button" onClick={signOut} className="btn-secondary px-6">
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex rounded-full border border-border bg-surface-2 p-1" role="tablist" aria-label="Account mode">
                {(
                  [
                    ['signin', 'Sign in'],
                    ['signup', 'Create account'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={mode === id}
                    onClick={() => switchMode(id)}
                    className={cx(
                      'flex-1 rounded-full py-2 text-xs font-medium transition sm:text-sm',
                      mode === id ? 'bg-surface text-ink shadow-card' : 'text-ink-muted hover:text-ink',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-6">
                <h2 className="text-2xl font-light tracking-tight text-ink">
                  {mode === 'signin' ? (
                    <>
                      Welcome <b className="font-semibold">back</b>
                    </>
                  ) : (
                    <>
                      Create your <b className="font-semibold">account</b>
                    </>
                  )}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {mode === 'signin'
                    ? 'Sign in to access the FindIt price comparison dashboard.'
                    : 'Create your FindIt account to enter the site.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {mode === 'signup' && (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-ink-muted">Full name</span>
                    <div className="relative flex items-center">
                      <User size={16} className="pointer-events-none absolute left-3.5 text-ink-subtle" />
                      <input
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Johnson"
                        className="input pl-10"
                      />
                    </div>
                  </label>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-ink-muted">Email address</span>
                  <div className="relative flex items-center">
                    <Mail size={16} className="pointer-events-none absolute left-3.5 text-ink-subtle" />
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input pl-10"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-ink-muted">Password</span>
                  <div className="relative flex items-center">
                    <Lock size={16} className="pointer-events-none absolute left-3.5 text-ink-subtle" />
                    <input
                      type={showPw ? 'text' : 'password'}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="input pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-3 text-ink-subtle hover:text-ink"
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex cursor-pointer items-center gap-2 text-ink-muted">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[rgb(var(--color-brand))]"
                    />
                    Remember this device
                  </label>
                  {mode === 'signin' && (
                    <button type="button" onClick={handleForgot} className="font-medium text-brand hover:underline">
                      Forgot password?
                    </button>
                  )}
                </div>

                {error && (
                  <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
                    {error}
                  </p>
                )}

                {resetSent && (
                  <p role="status" className="rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs text-success">
                    Password reset by email isn't set up yet. Write to immanuelsathiakumar2@gmail.com from {email.trim()} and we'll reset it for you.
                  </p>
                )}

                <button type="submit" disabled={busy} aria-busy={busy} className="btn-primary w-full py-3 disabled:opacity-60">
                  {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in to FindIt' : 'Create FindIt account'}
                  <ArrowRight size={16} />
                </button>
              </form>

              <p className="mt-6 text-center text-[11px] leading-relaxed text-ink-subtle">
                {LIVE
                  ? 'Your saved products and alerts follow your FindIt account to any device. Passwords are stored only as secure hashes.'
                  : 'Demo mode: your account session is kept only in this browser.'}
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
