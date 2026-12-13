import { useState } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import { EventItem } from '../types';
import { api, ApiClientError } from '../api/client';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function BookingModal({ event, onClose, onSuccess }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const totalPrice = (tickets * event.ticketPrice).toFixed(2);

  function updateTickets(next: number) {
    const clamped = Math.min(event.seatsAvailable, Math.max(1, Math.floor(next) || 1));
    setTickets(clamped);
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await api.bookTickets(event.id, tickets);
      onSuccess(`Booked ${tickets} pass${tickets > 1 ? 'es' : ''} for ${event.name}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-zinc-900 shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500" />
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                <Ticket className="h-3 w-3" />
                {event.eventCode}
              </span>
              <h2 className="mt-2 font-display text-xl font-bold text-white">{event.name}</h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                {event.venue} · {new Date(event.dateTime).toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Close booking dialog"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleConfirm} className="mt-6 space-y-5">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="ticket-count" className="font-semibold uppercase tracking-wider text-zinc-400">
                  Select Passes
                </label>
                <span className="font-mono text-zinc-400">{event.seatsAvailable} open</span>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateTickets(tickets - 1)}
                  disabled={tickets <= 1}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-zinc-950 text-zinc-200 transition hover:border-amber-400/50 disabled:opacity-40"
                  aria-label="Decrease ticket count"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-count"
                  type="number"
                  min={1}
                  max={event.seatsAvailable}
                  step={1}
                  value={tickets}
                  onChange={(e) => updateTickets(Number(e.target.value))}
                  className="h-11 flex-1 rounded-xl border border-white/10 bg-zinc-950 px-3 text-center font-mono text-base font-bold text-white focus:border-amber-400 focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => updateTickets(tickets + 1)}
                  disabled={tickets >= event.seatsAvailable}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-zinc-950 text-zinc-200 transition hover:border-amber-400/50 disabled:opacity-40"
                  aria-label="Increase ticket count"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-zinc-950/75 p-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Pass unit price</span>
                <span className="font-mono text-zinc-200">₹{event.ticketPrice.toFixed(2)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-400">
                <span>Quantity</span>
                <span className="font-mono text-zinc-200">× {tickets}</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-white/15 pt-3">
                <span className="text-sm font-semibold text-zinc-200">Total Locked Price</span>
                <span className="font-mono text-xl font-bold text-amber-400">₹{totalPrice}</span>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || tickets < 1 || tickets > event.seatsAvailable}
                className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Locking Seats...' : `Confirm Booking (₹${totalPrice})`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
