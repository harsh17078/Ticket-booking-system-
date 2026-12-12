import { useEffect, useState } from 'react';
import { Calendar, MapPin, Search, Tag, Ticket } from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import { EventItem } from '../types';
import { BookingModal } from '../components/BookingModal';

function getAvailabilityBadge(event: EventItem) {
  const hasStarted = new Date(event.dateTime) <= new Date();
  if (hasStarted) {
    return { label: 'Started', className: 'bg-slate-100 text-slate-600' };
  }
  if (event.seatsAvailable === 0) {
    return { label: 'Sold out', className: 'bg-rose-100 text-rose-700' };
  }
  if (event.seatsAvailable <= 5) {
    return {
      label: `Only ${event.seatsAvailable} left`,
      className: 'bg-amber-100 text-amber-800'
    };
  }
  return {
    label: `${event.seatsAvailable} seats left`,
    className: 'bg-emerald-100 text-emerald-700'
  };
}

export function EventsDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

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

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const query: Record<string, string> = {
        name: filters.name,
        venue: filters.venue,
        category: filters.category,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice
      };
      if (filters.fromDate) query.fromDate = new Date(filters.fromDate).toISOString();
      if (filters.toDate) query.toDate = new Date(filters.toDate).toISOString();

      const hasFilters = Object.values(query).some((v) => v.trim() !== '');
      const data = hasFilters ? await api.searchEvents(query) : await api.listEvents();
      setEvents(data.events);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setFilters({
      name: '',
      venue: '',
      category: '',
      fromDate: '',
      toDate: '',
      minPrice: '',
      maxPrice: ''
    });
    void loadUpcoming();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Upcoming Events</h1>
          <p className="text-sm text-slate-500">
            Browse upcoming live shows, conferences, and sports events.
          </p>
        </div>
      </div>

      {toast && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            placeholder="Search event name..."
            value={filters.name}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Venue..."
            value={filters.venue}
            onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              placeholder="Min ₹"
              value={filters.minPrice}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              min={0}
              placeholder="Max ₹"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col">
            <label className="mb-1 text-[11px] font-medium text-slate-500">From Date</label>
            <input
              type="datetime-local"
              value={filters.fromDate}
              onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col">
            <label className="mb-1 text-[11px] font-medium text-slate-500">To Date</label>
            <input
              type="datetime-local"
              value={filters.toDate}
              onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex items-end gap-2 sm:col-span-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">No events match your criteria</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing filters or check back later.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const badge = getAvailabilityBadge(event);
            const isDisabled =
              event.seatsAvailable === 0 || new Date(event.dateTime) <= new Date();

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {event.eventCode}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900">{event.name}</h2>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {event.venue}
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      {new Date(event.dateTime).toLocaleString()}
                    </p>
                    <p className="flex items-center gap-2 capitalize">
                      <Tag className="h-4 w-4 text-slate-400" />
                      {event.category}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs text-slate-500">Ticket Price</p>
                    <p className="text-lg font-bold text-slate-900">₹{event.ticketPrice.toFixed(2)}</p>
                  </div>
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setSelectedEvent(event)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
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
