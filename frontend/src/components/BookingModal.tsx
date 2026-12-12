import { useState } from 'react';
import { X } from 'lucide-react';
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

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await api.bookTickets(event.id, tickets);
      onSuccess(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              {event.eventCode}
            </span>
            <h2 className="mt-0.5 text-xl font-bold text-slate-900">{event.name}</h2>
            <p className="text-sm text-slate-500">
              {event.venue} · {new Date(event.dateTime).toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close booking dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="mt-5 space-y-4">
          <div>
            <label htmlFor="ticket-count" className="block text-sm font-medium text-slate-700">
              Number of tickets ({event.seatsAvailable} available)
            </label>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={tickets}
              onChange={(e) => setTickets(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              required
            />
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Price per ticket</span>
              <span>₹{event.ticketPrice.toFixed(2)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>Total Amount</span>
              <span>₹{totalPrice}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || tickets < 1 || tickets > event.seatsAvailable}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Booking...' : `Confirm Booking (₹${totalPrice})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
