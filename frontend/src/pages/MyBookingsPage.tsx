import { useEffect, useState } from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { api, ApiClientError } from '../api/client';
import { BookingItem } from '../types';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function loadBookings() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getMyBookings();
      setBookings(data.bookings);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBookings();
  }, []);

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    setError('');
    try {
      const res = await api.cancelBooking(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.booking : b)));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to cancel booking');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <span className="font-mono text-xs uppercase tracking-widest text-amber-400">
          Pass Wallet
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">My Bookings</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Your digital event passes. Confirmed tickets can be cancelled anytime before event start.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-3xl border border-white/10 bg-zinc-900/60" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-zinc-900/40 p-12 text-center">
          <Ticket className="mx-auto h-8 w-8 text-zinc-500" />
          <p className="mt-2 font-display text-lg font-semibold text-white">No passes yet</p>
          <p className="mt-1 text-sm text-zinc-400">Head to Events to lock in your first booking.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.event.dateTime) <= new Date();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <div
                key={booking.id}
                className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/80 shadow-xl"
              >
                <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-md border border-white/10 bg-zinc-950 px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-300">
                        {booking.event.eventCode}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                          booking.status === 'confirmed'
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                            : 'border-zinc-700 bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-bold text-white">
                      {booking.event.name}
                    </h2>

                    <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                        {booking.event.venue}
                      </span>
                      <span className="flex items-center gap-1.5 font-mono">
                        <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                        {new Date(booking.event.dateTime).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                      Locked Total
                    </p>
                    <p className="font-mono text-2xl font-bold text-amber-400">
                      ₹{booking.totalPrice.toFixed(2)}
                    </p>
                    <p className="font-mono text-xs text-zinc-400">
                      {booking.tickets} × ₹{booking.pricePerTicket.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="ticket-perforation flex flex-wrap items-center justify-between gap-3 bg-zinc-950/60 px-6 py-3.5">
                  <p className="font-mono text-[11px] text-zinc-500">
                    PASS #{booking.id.slice(0, 8).toUpperCase()} · BOOKED{' '}
                    {new Date(booking.bookedAt).toLocaleString()}
                  </p>
                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
