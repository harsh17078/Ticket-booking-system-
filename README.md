# EventHub — Event Ticket Booking System

A full-stack Event Ticket Booking System built with strict Test-Driven Development (Red-Green-Refactor), layered TypeScript architecture, atomic seat-reservation transactions, and a responsive React + Tailwind CSS SPA.

## Features

- **Authentication & RBAC:** JWT registration and login (`USER` and `ADMIN` roles), with self-assigned privilege escalation blocked on registration.
- **Event Management (Admin):** Create, update, delete events, and allocate extra seats (`POST /api/events/:id/add-seats`). Enforces unique `eventCode` (`409 Conflict`) and prevents reducing capacity below already-sold tickets.
- **Upcoming Events & Multi-Criteria Search:** Lists upcoming events ordered chronologically and supports case-insensitive partial search across name, venue, category, date range, and price range.
- **Concurrency-Safe Ticket Booking:** Uses atomic conditional seat decrements inside database transactions so parallel requests cannot oversell available seats, and stores ticket price snapshots at booking time.
- **Owner-Only Cancellation:** Users can view their booking history and cancel confirmed bookings before the event starts, atomically returning seats to the event pool and blocking double cancellations.
- **Interactive API Docs:** OpenAPI / Swagger UI available at `GET /docs`.

## Tech Stack

- **Backend:** Node.js, Express, TypeScript, Prisma ORM, SQLite (file-based `dev.db` and `test.db`), Zod, JWT, Vitest + Supertest
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)

## Architecture

The backend follows a layered SOLID design (`routes -> controllers -> services -> repositories`):

- `routes`: Express routing and auth/admin middleware wiring
- `controllers`: Zod request validation and HTTP status/response mapping
- `services`: Business invariants with repository interfaces injected for unit testing
- `repositories`: Prisma queries and atomic SQLite transactions
- `middleware/errorHandler.ts`: Unified `{ error: { code, message, details } }` error contract

## Local Setup & Run Instructions

### Prerequisites

- Node.js 20+ and npm

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

The backend runs on `http://localhost:4001` (Swagger docs at `http://localhost:4001/docs`).

Default seeded accounts:
- **Admin:** `admin@eventhub.local` / `AdminPassword123!`
- **User:** `user@eventhub.local` / `UserPassword123!`

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:4001`.

### 3. Running Tests & Coverage

Ensure the test database schema is synced first (only needed once or after schema changes):

```bash
cd backend
DATABASE_URL="file:./prisma/test.db?connection_limit=1" npx prisma db push --skip-generate
npm test
npm run test:coverage
```

## Design Decisions

- **UTC Time Handling:** All `dateTime` values are validated as ISO-8601 UTC timestamps and stored in UTC. An event is considered upcoming strictly when `dateTime > now`.
- **Case-Insensitive Partial Search:** Search queries on `name`, `venue`, and `category` use partial matching (`contains`, case-insensitive in SQLite), combined with optional `fromDate`, `toDate`, `minPrice`, and `maxPrice` filters.
- **Admin Provisioning:** Public `/api/auth/register` always creates `USER` accounts. Admin accounts are provisioned explicitly via `npm run seed` using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.
- **Updating Events After Bookings Exist:** Existing bookings store a snapshot of `pricePerTicket` and `totalPrice` at booking time, so later ticket price updates do not retroactively alter past bookings. `PUT /api/events/:id` preserves already-sold seat counts and rejects capacity reductions below sold tickets.
- **Concurrency Safety with SQLite:** SQLite runs in WAL mode with `connection_limit=1` and `PRAGMA busy_timeout = 5000`. Inside `bookTicketsAtomic`, the conditional `updateMany` (`seatsAvailable >= tickets AND dateTime > now`) executes first inside `$transaction` to avoid read-to-write lock upgrade deadlocks and prevent overselling.

## Screenshots

### Sign In
![Login Page](docs/screenshots/01-login.png)

### Upcoming Events Dashboard & Search
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### Ticket Picker & Total Price Confirmation
![Booking Modal](docs/screenshots/03-booking-modal.png)

### My Bookings & Cancellation
![My Bookings](docs/screenshots/04-my-bookings.png)

### Admin Event & Seat Management
![Admin Panel](docs/screenshots/05-admin-panel.png)

## Test Report

All 6 test suites (31 unit and integration tests) pass with **92.30% statement/line coverage** and **98.38% function coverage**. See [TEST_REPORT.md](TEST_REPORT.md) for the full breakdown.

## My AI Usage

- **AI Tool Used:** Antigravity IDE coding agent.
- **How It Was Used:**
  - Scaffolded the TypeScript Express + Prisma + Vitest backend and React + Tailwind CSS frontend structure.
  - Followed a strict Red-Green-Refactor workflow: generating failing unit/integration tests first, verifying test failures, implementing minimal passing code, and refactoring shared helpers (`roundCurrency`) into separate commits with `Co-authored-by` trailers.
  - Drafted OpenAPI specification, GitHub Actions CI workflow, and documentation structure.
- **Human Review, Adjustments & Caught Issues:**
  - **SQLite Lock-Upgrade Deadlock:** Under the 20-request parallel booking concurrency test, the initial `findUnique`-then-`updateMany` transaction order caused `SQLITE_BUSY` / Prisma `P2028` timeouts on queued writers. Reordered the transaction to execute the conditional `updateMany` write first, increased `maxWait`/`timeout`, enabled WAL mode, and set `connection_limit=1` so all 20 parallel requests resolved deterministically (5 succeeded, 15 received `409`).
  - **Port Collision & Dev Proxy:** Local port `4000` collided with an active local process during browser verification, so backend config and Vite proxy were switched to port `4001`.
  - **Frontend Build & Asset Verification:** Fixed React 19 `JSX.Element` and `ImportMeta.env` TypeScript errors during `tsc -b`, and added an inline SVG favicon after headless browser inspection flagged 404 console errors.
- **Reflection:** Driving the AI through small TDD slices made every generated module straightforward to inspect and test. The concurrency test in particular proved essential because it surfaced a real database locking edge case that static code review alone would have missed.
