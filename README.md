# ROV Equipment Tracker

A full-stack equipment tracking dashboard built for companies operating underwater robots (ROVs) and subsea support gear. Operators can sign in, manage equipment records, update readiness statuses directly from the table, and watch changes propagate live across all open browser tabs over WebSockets.

---

## Features

- **CRUD Equipment Management:** List, add, edit, and delete subsea equipment (`name`, `type`, `status`).
- **Real-Time Live Updates (Socket.IO):** Every successful create, update, or delete broadcasts `equipment:created`, `equipment:updated`, or `equipment:deleted` to all connected clients. Status changes appear in every open tab without refreshing.
- **Reconnect Sync:** Clients automatically refetch the full equipment list when a WebSocket reconnects so no updates are missed during temporary drops.
- **JWT Authentication (Bonus):** Sign in and create account (`register`) endpoints backed by `bcrypt` password hashing and JWT verification on both protected REST routes and the Socket.IO handshake.
- **Operational UI:**
  - Fleet status summary cards (`Total`, `Available`, `In Use`, `Maintenance`, `Retired`)
  - Colored status badges and inline quick-status dropdown in every row
  - Shared Add/Edit modal and delete confirmation modal
  - Search by name or type and filter by status
  - Loading skeletons, empty states, error/retry states, toast notifications
  - Live WebSocket connection indicator (`Live`, `Reconnecting...`, `Offline`)
  - Responsive layout (table on desktop, card view on mobile)
- **Docker Compose Setup (Bonus):** One-command startup (`docker compose up --build`) with PostgreSQL, automatic migrations, seed data, API server, and Nginx-served frontend.

---

## Architecture Overview

```text
┌─────────────────────┐        HTTP /api/*         ┌─────────────────────────┐       ┌──────────────┐
│  React + Vite SPA   │ ◄────────────────────────► │  Express + TypeScript   │ ◄───► │  PostgreSQL  │
│  (Tailwind CSS)     │        WS /socket.io       │  + Socket.IO + Prisma   │       │  (Prisma)    │
└─────────────────────┘ ◄────────────────────────► └─────────────────────────┘       └──────────────┘
  Vite dev proxy (dev)                               routes → controllers → services
  Nginx proxy (Docker)                               Zod validation + JWT middleware
```

### Folder Structure

```text
equipment-tracker/
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
├── server/
│   ├── Dockerfile
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/env.ts
│   │   ├── lib/            # prisma, jwt, socket, errors
│   │   ├── validation/     # Zod schemas
│   │   ├── services/       # Prisma DB logic
│   │   ├── controllers/    # HTTP handling + socket emits
│   │   ├── middleware/     # auth, validate, error handling
│   │   ├── routes/         # Express routers
│   │   ├── app.ts          # Express app factory (testable)
│   │   └── server.ts       # HTTP + Socket.IO entrypoint
│   └── tests/              # Vitest + Supertest API tests
└── client/
    ├── Dockerfile
    ├── nginx.conf
    ├── .env.example
    └── src/
        ├── api/            # Typed fetch wrapper & endpoints
        ├── components/     # Badge, Table, Modals, ConnectionIndicator
        ├── hooks/          # useAuth, useEquipmentSocket
        ├── pages/          # LoginPage, DashboardPage
        └── types/          # Shared frontend types
```

---

## Demo Login

The database seed creates one demo operator account (configurable via `DEMO_USERNAME` and `DEMO_PASSWORD`) and 8 sample ROV equipment records:

| Username   | Password           |
| ---------- | ------------------ |
| `operator` | `rov-password-123` |

---

## Environment Variables & Git Safety

> **Note:** Real `.env` files (`.env`, `server/.env`, `client/.env`) are **not** included in this repository and are explicitly ignored by `.gitignore` so secrets are never pushed to GitHub. Only safe template files (`.env.example`) are committed.

---

## Running with Docker (Recommended)

Requires Docker and Docker Compose.

```bash
# Optional: copy root env example to customize ports or secrets
cp .env.example .env

# Build and start PostgreSQL, API server, and frontend
docker compose up --build
```

- **App UI:** http://localhost:5173
- **API:** http://localhost:4000/api
- **Health check:** http://localhost:4000/api/health

On startup, the `server` container waits for PostgreSQL to be healthy, runs `prisma migrate deploy`, executes the idempotent seed script, and starts the Node.js server.

To stop and remove containers:

```bash
docker compose down
# Add -v to also delete the PostgreSQL volume
```

---

## Running Locally (Without Docker)

### Prerequisites
- Node.js 20+ and npm
- A running PostgreSQL instance

### 1. Start the Backend

```bash
cd server
cp .env.example .env
# Edit .env so DATABASE_URL points to your PostgreSQL database

npm install
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
npm run dev
```

The API and Socket.IO server run on `http://localhost:4000`.

### 2. Start the Frontend

In a second terminal:

```bash
cd client
npm install
npm run dev
```

The UI runs on `http://localhost:5173` and proxies `/api` and `/socket.io` requests to `http://localhost:4000`.

### Running Tests & Builds

```bash
# Server type-check, build, and API tests
cd server
npm run typecheck
npm run build
npm test

# Client type-check and production build
cd ../client
npm run build
```

---

## API Endpoints

All `/api/equipment` routes require the header:

```text
Authorization: Bearer <jwt_token>
```

| Method   | Path                  | Auth | Description                                           | Status Codes          |
| -------- | --------------------- | ---- | ----------------------------------------------------- | --------------------- |
| `GET`    | `/api/health`         | No   | Server health check                                   | `200`                 |
| `POST`   | `/api/auth/register`  | No   | Create a new user account and receive `{ token, user }` | `201`, `400`, `409`   |
| `POST`   | `/api/auth/login`     | No   | Authenticate user and receive `{ token, user }`       | `200`, `400`, `401`   |
| `GET`    | `/api/equipment`      | Yes  | List equipment (optional `?search=` and `?status=`)   | `200`, `400`, `401`   |
| `POST`   | `/api/equipment`      | Yes  | Create equipment (`{ name, type, status? }`)          | `201`, `400`, `401`   |
| `PUT`    | `/api/equipment/:id`  | Yes  | Update equipment (`{ name, type, status }`)           | `200`, `400`, `401`, `404` |
| `DELETE` | `/api/equipment/:id`  | Yes  | Delete equipment by UUID                              | `204`, `400`, `401`, `404` |

### Consistent Error Format

All errors return JSON in this shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request input",
    "details": [
      {
        "field": "name",
        "message": "Name is required"
      }
    ]
  }
}
```

### Real-Time Socket.IO Events

Clients authenticate during the Socket.IO handshake via `auth: { token }` (or `Authorization: Bearer <token>` header). Invalid or missing tokens are rejected with `UNAUTHORIZED`.

| Event               | Payload                | Emitted After             |
| ------------------- | ---------------------- | ------------------------- |
| `equipment:created` | Full `Equipment` item  | `POST /api/equipment`     |
| `equipment:updated` | Full `Equipment` item  | `PUT /api/equipment/:id`  |
| `equipment:deleted` | `{ id: string }`       | `DELETE /api/equipment/:id` |

---

## Key Design Decisions

1. **Clear Server Layering (`routes → controllers → services`):** Keeps HTTP concerns, input validation, and Prisma persistence separate without introducing unnecessary repository abstractions.
2. **Emit Events After DB Writes:** Controllers emit Socket.IO events strictly after Prisma operations succeed, so clients never see phantom state if a write fails.
3. **Full List in Client State + Reconnect Refetch:** Filtering and summary counts are computed in memory from the full list so live socket updates immediately reflect in totals and active filters. On socket reconnect, the client refetches `/api/equipment` to recover any missed events.
4. **Full `PUT` Payload for Quick Status Updates:** The inline status dropdown sends `{ name, type, status }` to `PUT /api/equipment/:id`, keeping the API strictly to the requested REST endpoints.
5. **Same-Origin Proxying:** Vite's dev proxy and Nginx in Docker proxy `/api` and `/socket.io` under one origin, avoiding fragile cross-origin cookie/CORS setups.
6. **`bcryptjs` for Password Hashing:** Produces standard bcrypt hashes without requiring native C++ build toolchains on Windows or Alpine Linux containers.
7. **Prisma UUIDs & Enum:** Ensures safe identifiers and database-level integrity for `EquipmentStatus`.

---

## Possible Improvements

- Add **user registration, roles (admin vs. read-only viewer), and refresh tokens** using HttpOnly cookies.
- Store an **audit log / status history** per equipment item (who changed status, from/to what, and when).
- Add **optimistic locking (`version` or `updatedAt` check)** to avoid silent overwrites when two operators edit the same item simultaneously.
- Add **server-side pagination** and sorting for large fleets (1,000+ assets).
- Add **end-to-end tests** (e.g., Playwright) verifying two browser tabs syncing live, plus **integration tests** running against an ephemeral PostgreSQL test database in CI.
- Add structured request logging (e.g., `pino`), rate limiting on `/api/auth/login`, and `helmet` security headers.
