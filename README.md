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

Vitest automatically syncs the file-based SQLite test database (`backend/prisma/test.db`) via `tests/globalSetup.ts` before running:

```bash
cd backend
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

- **AI Tool Used:** Antigravity IDE (AI coding assistant).

- **Contribution Split (~70% My Engineering & Review / ~30% AI Assistance):**
  - **My Contribution (~70%):** Analysed the assessment specification, defined the layered SOLID architecture (`routes -> controllers -> services -> repositories`), chose the SQLite transaction and UTC data-modeling rules, directed the Red-Green-Refactor TDD order, reviewed and refined every module, verified UI and API behavior locally, and investigated runtime/CI failures.
  - **AI Assistance (~30%):** Used Antigravity as an accelerator for boilerplate scaffolding, repetitive CRUD/UI wiring, initial test skeletons, OpenAPI setup, and documentation formatting.

- **How I Used It:**
  - Used Antigravity as a development assistant to explore implementation approaches and speed up repetitive coding tasks.
  - Took assistance with backend API scaffolding, React + Tailwind component wiring, and Prisma schema/query boilerplate.
  - Used AI suggestions for debugging, identifying edge cases (such as `0`, negative, non-integer, and capacity-below-booked validations), and standardizing `{ error: { code, message, details } }` error responses.
  - Consulted AI while investigating SQLite transaction locking during the 20-request parallel booking test (`updateMany`-first write ordering, WAL mode, and `connection_limit=1`) and diagnosing the CI `test.db` path mismatch.
  - Used AI assistance to expand test coverage (92.30% overall) and structure project documentation.

- **My Contribution and Review:**
  - Analysed the assessment requirements and mapped every business rule into explicit test cases before implementation.
  - Made architectural and product decisions based on the spec (UTC event start boundaries, price snapshots on bookings, owner-only single cancellation, and atomic seat updates).
  - Reviewed and refined AI-assisted implementations, including splitting `tsconfig.build.json` and resolving React 19 TypeScript build issues and port `4000` -> `4001` dev conflicts.
  - Ran the backend Vitest suite, frontend production build, and live browser flows to validate functionality end-to-end.
  - Investigated technical issues (SQLite lock-upgrade timeouts and GitHub Actions schema path resolution) and verified fixes through automated tests.

- **Reflection:**
  I used Antigravity as a development accelerator rather than relying on its suggestions without verification. Keeping AI usage focused on ~30% scaffolding and exploration while owning the requirements analysis, TDD pacing, code review, and debugging reduced repetitive typing without sacrificing engineering rigor. The process strengthened my practical understanding of layered TypeScript architecture, database transactions, concurrency handling, and test-driven development.
