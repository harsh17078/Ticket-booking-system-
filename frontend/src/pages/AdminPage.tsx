import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Admin Event Management</h1>
      <p className="mt-1 text-sm text-slate-500">Create, edit, delete events, and allocate seats.</p>

      {message && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSaveEvent}
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {editingId ? 'Edit Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
              className="text-sm font-medium text-slate-500 hover:text-slate-800"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Event Code</label>
            <input
              type="text"
              required
              placeholder="CONF-2026"
              value={form.eventCode}
              onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Event Name</label>
            <input
              type="text"
              required
              placeholder="Developer Summit"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Venue</label>
            <input
              type="text"
              required
              placeholder="Bengaluru Hall"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Date & Time</label>
            <input
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Ticket Price (₹)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              required
              value={form.ticketPrice}
              onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Seats Available</label>
            <input
              type="number"
              min={editingId ? 0 : 1}
              step={1}
              required
              value={form.seatsAvailable}
              onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {editingId ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading events...</div>
        ) : (
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date & Venue</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3">Add Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{event.name}</p>
                    <p className="text-xs text-slate-500">
                      {event.eventCode} · <span className="capitalize">{event.category}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <p>{new Date(event.dateTime).toLocaleString()}</p>
                    <p className="text-xs text-slate-500">{event.venue}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    ₹{event.ticketPrice.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {event.seatsAvailable} / {event.totalSeats}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        placeholder="+seats"
                        value={seatInputs[event.id] || ''}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                        }
                        className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSeats(event.id)}
                        className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700"
                      >
                        Add
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(event)}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                        title="Edit event"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(event.id)}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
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
