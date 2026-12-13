import { useEffect, useState } from 'react';
import { Calendar, Flame, MapPin, RotateCcw, Search, SlidersHorizontal, Ticket } from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import { EventItem } from '../types';
import { BookingModal } from '../components/BookingModal';

const CATEGORY_ACCENT: Record<string, string> = {
  concert: 'from-fuchsia-500 via-rose-500 to-amber-400',
  conference: 'from-cyan-400 via-sky-500 to-indigo-500',
  sports: 'from-emerald-400 via-teal-500 to-cyan-500',
  theatre: 'from-amber-400 via-orange-500 to-rose-500'
};

function getAvailabilityBadge(event: EventItem) {
  const hasStarted = new Date(event.dateTime) <= new Date();
  if (hasStarted) {
    return {
      label: 'Started',
      className: 'border-zinc-700 bg-zinc-800/80 text-zinc-400'
    };
  }
  if (event.seatsAvailable === 0) {
    return {
      label: 'Sold out',
      className: 'border-rose-500/30 bg-rose-500/15 text-rose-300'
    };
  }
  if (event.seatsAvailable <= 5) {
    return {
      label: `Only ${event.seatsAvailable} left`,
      className: 'border-amber-400/40 bg-amber-400/15 text-amber-300'
    };
  }
  return {
    label: `${event.seatsAvailable} seats left`,
    className: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
  };
}

export function EventsDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [filters, setFilters] = useState({
    name: '',
    venue: '',
    category: '',
    fromDate: '',
    toDate: '',
    minPrice: '',
    maxPrice: ''
  });

  async function loadUpcoming() {
    setLoading(true);
    setError('');
    try {
      const data = await api.listEvents();
      setEvents(data.events);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUpcoming();
  }, []);

  async function executeSearch(nextFilters: typeof filters) {
    setLoading(true);
    setError('');
    try {
      const query: Record<string, string> = {
        name: nextFilters.name,
        venue: nextFilters.venue,
        category: nextFilters.category,
        minPrice: nextFilters.minPrice,
        maxPrice: nextFilters.maxPrice
      };
      if (nextFilters.fromDate) query.fromDate = new Date(nextFilters.fromDate).toISOString();
      if (nextFilters.toDate) query.toDate = new Date(nextFilters.toDate).toISOString();

      const hasFilters = Object.values(query).some((v) => v.trim() !== '');
      const data = hasFilters ? await api.searchEvents(query) : await api.listEvents();
      setEvents(data.events);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    void executeSearch(filters);
  }

  function handleQuickCategory(cat: string) {
    const next = { ...filters, category: cat };
    setFilters(next);
    void executeSearch(next);
  }

  function handleReset() {
    const cleared = {
      name: '',
      venue: '',
      category: '',
      fromDate: '',
      toDate: '',
      minPrice: '',
      maxPrice: ''
    };
    setFilters(cleared);
    void loadUpcoming();
  }

  const totalOpenSeats = events.reduce((acc, item) => acc + item.seatsAvailable, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <section className="relative mb-8 overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/65 p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              Live Box Office Lineup
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-zinc-400">
              Reserve verified seats across concerts, tech summits, sports finals, and live theatre.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex">
            <div className="rounded-2xl border border-white/10 bg-zinc-950/70 px-4 py-3">
              <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Active Shows
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold text-white">{events.length}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-zinc-950/70 px-4 py-3">
              <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Open Seats
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold text-amber-400">{totalOpenSeats}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {[
            { label: 'All Stages', value: '' },
            { label: 'Concert', value: 'concert' },
            { label: 'Conference', value: 'conference' },
            { label: 'Sports', value: 'sports' },
            { label: 'Theatre', value: 'theatre' }
          ].map((pill) => {
            const active = filters.category === pill.value;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => handleQuickCategory(pill.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-amber-400 text-zinc-950'
                    : 'border border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </section>

      {toast && (
        <div className="mb-6 flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="mb-8 rounded-2xl border border-white/10 bg-zinc-900/60 p-4 backdrop-blur"
      >
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search event name..."
              value={filters.name}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-zinc-950/80 py-2 pl-10 pr-3 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <input
            type="text"
            placeholder="Venue..."
            value={filters.venue}
            onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
            className="rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none md:w-52"
          />
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-zinc-300 transition hover:border-white/25 hover:text-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-zinc-950 transition hover:bg-amber-300"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-400 transition hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        {showAdvanced && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="">All categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
            <input
              type="number"
              min={0}
              placeholder="Min ₹"
              value={filters.minPrice}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
              className="rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
            />
            <input
              type="number"
              min={0}
              placeholder="Max ₹"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
              className="rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
            />
            <input
              type="datetime-local"
              aria-label="From Date"
              value={filters.fromDate}
              onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
              className="rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs text-zinc-200 focus:border-amber-400 focus:outline-none"
            />
            <input
              type="datetime-local"
              aria-label="To Date"
              value={filters.toDate}
              onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
              className="rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs text-zinc-200 focus:border-amber-400 focus:outline-none"
            />
          </div>
        )}
      </form>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-3xl border border-white/10 bg-zinc-900/60 p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-zinc-900/40 p-12 text-center">
          <p className="font-display text-lg font-semibold text-white">No events match your criteria</p>
          <p className="mt-1 text-sm text-zinc-400">Clear filters or pick another category above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const badge = getAvailabilityBadge(event);
            const isDisabled =
              event.seatsAvailable === 0 || new Date(event.dateTime) <= new Date();
            const gradient =
              CATEGORY_ACCENT[event.category.toLowerCase()] || 'from-amber-400 to-rose-500';
            const fillPct =
              event.totalSeats > 0
                ? Math.round((event.seatsAvailable / event.totalSeats) * 100)
                : 0;

            return (
              <article
                key={event.id}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/80 shadow-xl transition hover:-translate-y-0.5 hover:border-white/20"
              >
                <div>
                  <div className={`h-1.5 w-full bg-gradient-to-r ${gradient}`} />
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border border-white/10 bg-zinc-950/80 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-300">
                        {event.eventCode}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-amber-400/90">
                      {event.category}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold leading-snug text-white">
                      {event.name}
                    </h2>

                    <div className="mt-4 space-y-2 text-xs text-zinc-400">
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                        {event.venue}
                      </p>
                      <p className="flex items-center gap-2 font-mono">
                        <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                        {new Date(event.dateTime).toLocaleString()}
                      </p>
                    </div>

                    <div className="mt-4">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${gradient}`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="ticket-perforation flex items-center justify-between bg-zinc-950/60 px-5 py-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                      Pass Price
                    </p>
                    <p className="font-mono text-lg font-bold text-white">
                      ₹{event.ticketPrice.toFixed(2)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setSelectedEvent(event)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/15 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none"
                  >
                    <Ticket className="h-4 w-4" />
                    Book
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onSuccess={(message) => {
            setSelectedEvent(null);
            setToast(message);
            void loadUpcoming();
          }}
        />
      )}
    </div>
  );
}
