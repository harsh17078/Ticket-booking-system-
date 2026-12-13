import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../api/client';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-6xl items-center px-4 py-10 sm:px-6">
      <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="hidden space-y-6 lg:col-span-6 lg:block">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 font-mono text-xs uppercase tracking-widest text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Live Events · Instant Passes
          </span>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl">
            Front-row access to every stage in town.
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-zinc-400">
            Browse upcoming concerts, tech conferences, sports finals, and theatre nights with
            real-time seat locks and instant digital passes.
          </p>

          <div className="max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/80 shadow-2xl">
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-500" />
            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-amber-300">CONC-2026</span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
                  ATOMIC LOCK
                </span>
              </div>
              <p className="mt-2 font-display text-lg font-bold text-white">
                Midnight Indie Synth Concert
              </p>
              <p className="text-xs text-zinc-400">Mumbai Dome Arena · Verified Stub</p>
            </div>
            <div className="ticket-perforation flex items-center justify-between bg-zinc-950/60 px-5 py-3 text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                Price locked on booking
              </span>
              <span className="font-mono font-semibold text-white">₹1299.00</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="mx-auto max-w-md rounded-3xl border border-white/10 bg-zinc-900/75 p-8 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center gap-2 text-amber-400">
              <Ticket className="h-5 w-5" />
              <span className="font-mono text-xs uppercase tracking-widest">Box Office Entry</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">Sign in to StagePass</h2>
            <p className="mt-1 text-sm text-zinc-400">
              Enter your credentials to book seats or manage events.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                  required
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                  required
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Enter StagePass'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 rounded-xl border border-white/10 bg-zinc-950/60 p-3">
              <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                Quick Demo Access
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('user@eventhub.local');
                    setPassword('UserPassword123!');
                  }}
                  className="flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-amber-400/40 hover:text-amber-300"
                >
                  Fill Attendee
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@eventhub.local');
                    setPassword('AdminPassword123!');
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-amber-400/40 hover:text-amber-300"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                  Fill Admin
                </button>
              </div>
            </div>

            <p className="mt-5 text-center text-sm text-zinc-400">
              New to StagePass?{' '}
              <Link to="/register" className="font-semibold text-amber-400 hover:text-amber-300">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
