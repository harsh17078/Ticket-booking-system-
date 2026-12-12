# Test Report — Event Ticket Booking System

Executed against real file-based SQLite test database (`backend/prisma/test.db`) using Vitest and Supertest.

## Summary

- **Test Files:** 6 passed (6 total)
- **Test Cases:** 31 passed (31 total)
- **Duration:** 27.10s
- **Frontend Production Build (`tsc -b && vite build`):** Passed (0 errors)

## Suite Breakdown

| Suite | Type | Tests | Status |
| --- | --- | --- | --- |
| `tests/unit/authMiddleware.test.ts` | Unit | 4 | Passed |
| `tests/unit/eventsService.test.ts` | Unit | 2 | Passed |
| `tests/unit/bookingsService.test.ts` | Unit | 2 | Passed |
| `tests/integration/auth.test.ts` | Integration | 6 | Passed |
| `tests/integration/events.test.ts` | Integration | 8 | Passed |
| `tests/integration/bookings.test.ts` | Integration | 9 | Passed |

## Coverage (`vitest run --coverage`)

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **92.30** | **76.64** | **98.38** | **92.30** |
| `src/app.ts` | 95.45 | 100 | 100 | 95.45 |
| `src/errors/AppError.ts` | 100 | 100 | 100 | 100 |
| `src/middleware/auth.ts` | 82.75 | 81.81 | 100 | 82.75 |
| `src/middleware/errorHandler.ts` | 81.57 | 66.66 | 100 | 81.57 |
| `src/modules/auth/*` | 98.21 | 85.71 | 100 | 98.21 |
| `src/modules/events/*` | 89.96 | 74.68 | 95.83 | 89.96 |
| `src/modules/bookings/*` | 94.28 | 84.61 | 100 | 94.28 |
| `src/utils/currency.ts` | 100 | 100 | 100 | 100 |

## Key Verified Business & Concurrency Scenarios

- **Unique Event Code (`409 Conflict`):** Enforced on both `POST /api/events` and `PUT /api/events/:id`.
- **Ticket Boundary Validation:** `0`, `-2`, `1.5`, and `seatsAvailable + 1` rejected with zero change to `seatsAvailable`; `1` and exact remaining seats succeed.
- **Past / Started Event Protection:** Booking and cancellation both reject once `event.dateTime <= now` (`400 EVENT_ALREADY_STARTED`).
- **Price Snapshot Integrity:** Subsequent admin price updates do not mutate `totalPrice` on existing bookings.
- **Concurrency Safety:** 20 parallel `POST /api/events/:id/book` requests competing for 5 available seats yield exactly 5 `201 Created` responses, 15 `409 INSUFFICIENT_SEATS` responses, and `0` final `seatsAvailable`.
- **Owner-Only & Idempotent Cancellation:** Non-owners receive `403 FORBIDDEN`; double cancel returns `409 ALREADY_CANCELLED`; successful cancel refunds seats atomically.
