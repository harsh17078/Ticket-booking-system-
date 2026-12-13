import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-amber-400 text-zinc-950 shadow-sm shadow-amber-400/20'
        : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-zinc-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-zinc-950 shadow-lg shadow-amber-500/20 transition group-hover:scale-105">
            <Sparkles className="h-4 w-4 stroke-[2.2]" />
          </span>
          <div className="leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              StagePass
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-amber-400/80">
              Live Box Office
            </span>
          </div>
        </Link>

        {user ? (
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <nav className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
              <NavLink to="/" end className={linkClass}>
                <CalendarDays className="h-4 w-4" />
                Events
              </NavLink>
              <NavLink to="/bookings" className={linkClass}>
                <Ticket className="h-4 w-4" />
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={linkClass}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </NavLink>
              )}
            </nav>

            <div className="flex items-center gap-3 pl-1">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-zinc-100">{user.name}</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-amber-400">
                  {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-full px-4 py-1.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-amber-400 px-4 py-1.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300"
            >
              Get Passes
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
