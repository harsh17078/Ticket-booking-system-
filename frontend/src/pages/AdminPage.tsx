import { useEffect, useState } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import { EventItem } from '../types';

const emptyForm = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '499',
  seatsAvailable: '50'
};

function toLocalInputValue(iso: string): string {
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadAllEvents() {
    setLoading(true);
    try {
      const data = await api.listEvents(true);
      setEvents(data.events);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAllEvents();
  }, []);

  async function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable)
    };

    try {
      if (editingId) {
        await api.updateEvent(editingId, payload);
        setMessage('Event updated successfully');
      } else {
        await api.createEvent(payload);
        setMessage('Event created successfully');
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadAllEvents();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to save event');
    }
  }

  function startEdit(event: EventItem) {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalInputValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable)
    });
    setError('');
    setMessage('');
  }

  async function handleDelete(id: string) {
    setError('');
    setMessage('');
    try {
      await api.deleteEvent(id);
      setMessage('Event deleted');
      await loadAllEvents();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Delete failed');
    }
  }

  async function handleAddSeats(id: string) {
    const seats = Number(seatInputs[id] || 0);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of at least 1 seat to add');
      return;
    }

    setError('');
    setMessage('');
    try {
      await api.addSeats(id, seats);
      setSeatInputs((prev) => ({ ...prev, [id]: '' }));
      setMessage(`Added ${seats} seats`);
      await loadAllEvents();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to add seats');
    }
  }

  const totalSeats = events.reduce((sum, ev) => sum + ev.totalSeats, 0);
  const openSeats = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);
  const soldSeats = totalSeats - openSeats;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-amber-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Box Office Operations
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Admin Event Management
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Create, edit, delete events, and allocate extra seat capacity.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 px-4 py-2.5">
            <p className="font-mono text-[10px] uppercase text-zinc-500">Events</p>
            <p className="font-mono text-lg font-bold text-white">{events.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 px-4 py-2.5">
            <p className="font-mono text-[10px] uppercase text-zinc-500">Sold</p>
            <p className="font-mono text-lg font-bold text-emerald-400">{soldSeats}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/80 px-4 py-2.5">
            <p className="font-mono text-[10px] uppercase text-zinc-500">Open</p>
            <p className="font-mono text-lg font-bold text-amber-400">{openSeats}</p>
          </div>
        </div>
      </div>

      {message && (
        <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSaveEvent}
        className="mt-6 rounded-3xl border border-white/10 bg-zinc-900/75 p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            {editingId ? 'Edit Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
              className="text-xs font-medium text-zinc-400 hover:text-white"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Event Code
            </label>
            <input
              type="text"
              required
              placeholder="CONF-2026"
              value={form.eventCode}
              onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 font-mono text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Event Name
            </label>
            <input
              type="text"
              required
              placeholder="Developer Summit"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Venue
            </label>
            <input
              type="text"
              required
              placeholder="Bengaluru Hall"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Ticket Price (₹)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              required
              value={form.ticketPrice}
              onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Seats Available
            </label>
            <input
              type="number"
              min={editingId ? 0 : 1}
              step={1}
              required
              value={form.seatsAvailable}
              onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/15 transition hover:bg-amber-300"
            >
              <Plus className="h-4 w-4" />
              {editingId ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-8 overflow-x-auto rounded-3xl border border-white/10 bg-zinc-900/75 shadow-xl">
        {loading ? (
          <div className="p-8 text-center text-sm text-zinc-400">Loading events...</div>
        ) : (
          <table className="min-w-full divide-y divide-white/10 text-left text-sm">
            <thead className="bg-zinc-950/60 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Date & Venue</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5">Add Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {events.map((event) => (
                <tr key={event.id} className="transition hover:bg-white/[0.03]">
                  <td className="px-5 py-3.5">
                    <p className="font-display font-semibold text-white">{event.name}</p>
                    <p className="font-mono text-xs text-zinc-400">
                      {event.eventCode} · <span className="capitalize">{event.category}</span>
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-zinc-300">
                    <p className="font-mono text-xs">{new Date(event.dateTime).toLocaleString()}</p>
                    <p className="text-xs text-zinc-400">{event.venue}</p>
                  </td>
                  <td className="px-5 py-3.5 font-mono font-semibold text-amber-400">
                    ₹{event.ticketPrice.toFixed(2)}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-zinc-200">
                    {event.seatsAvailable} / {event.totalSeats}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        placeholder="+seats"
                        value={seatInputs[event.id] || ''}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                        }
                        className="w-20 rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-white placeholder-zinc-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSeats(event.id)}
                        className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-amber-400 hover:text-zinc-950"
                      >
                        Add
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(event)}
                        className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-amber-300"
                        title="Edit event"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(event.id)}
                        className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                        title="Delete event"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
