# Event Organising

Full-stack app: Flutter frontend + Node/Express API + MongoDB. Users browse services, book vendors/hotels/experts; vendors manage bookings; admins approve vendors and view reports.

## Project structure

```
eventorganising/
├── backend/          # Node.js + Express + Prisma (MongoDB)
│   ├── prisma/       # Schema, seed
│   ├── scripts/      # E2E flow test
│   └── src/
│       ├── config/   # Env, logger
│       ├── middleware/
│       └── modules/  # auth, user-api, vendor, hotel, expert, admin, ...
├── frontend/         # Flutter (web / mobile)
│   └── lib/
│       ├── config/   # Router, theme
│       ├── core/     # API client, errors, storage, widgets
│       ├── data/     # Sources, repos, models
│       ├── domain/   # Entities, repos, use cases
│       └── presentation/ # Screens, controllers, providers
├── RUN_LOCAL.md      # Detailed run & troubleshooting
└── README.md         # This file
```

## Prerequisites

- **Node.js** 18+ and npm
- **Flutter** SDK
- **MongoDB** (local or Atlas)

## Quick start

### 1. Backend

```bash
cd backend
cp .env.example .env   # then set DATABASE_URL, JWT_SECRET
npm install
npx prisma generate
npx prisma db push    # sync schema
npm run seed          # optional: test data
npm run dev
```

Runs at **http://localhost:3000** (or `PORT` in `.env`).

### 2. Frontend

```bash
cd frontend
flutter pub get
flutter run -d chrome
```

Runs at **http://localhost:8080** (web-server) or in Chrome. API base URL defaults to `http://localhost:3000` (see [Env config](#env-config)).

### 3. Verify

- Backend: `curl http://localhost:3000/health` → `{"status":"ok","database":"connected"}`
- Backend: `curl http://localhost:3000/services` → JSON array (if you see "Cannot GET /services", stop whatever is on port 3000 and restart backend).
- Frontend: open app → **Browse** → **Book** / **My Bookings**

## Env config

### Backend (`backend/.env`)

| Variable        | Required | Description |
|----------------|----------|-------------|
| `DATABASE_URL` | Yes      | MongoDB connection string |
| `JWT_SECRET`   | Yes      | Min 32 chars in production |
| `PORT`         | No       | Default 3000 |
| `CORS_ORIGIN`  | No       | Comma-separated origins (e.g. `http://localhost:8080`) |
| `JWT_EXPIRES_IN` | No     | Default `1d` |

Copy from `backend/.env.example` and fill values.

### Frontend

- **Development:** API base URL is `http://localhost:3000` (see `frontend/lib/core/constants/app_constants.dart`).
- **Production:** Build with `--dart-define=API_BASE_URL=https://your-api.com` (or set in CI).

## Scripts

| Command | Where | Description |
|---------|--------|-------------|
| `npm run dev` | backend | Start API (watch) |
| `npm run build` | backend | Compile TypeScript to `dist/` |
| `npm run start` | backend | Run `dist/src/server.js` |
| `npm run seed` | backend | Seed DB (admin, provider, hotel, expert, customer) |
| `npm run e2e:flow` | backend | E2E test: register → book → admin approve → review |
| `flutter run -d chrome` | frontend | Run Flutter web |

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Port in use | Stop process on that port or set `PORT` (backend) / use different port for Flutter. |
| DB connection failed | Start MongoDB; set `DATABASE_URL` in `backend/.env`. |
| Cannot GET /services | Restart backend so user-api routes are loaded. |
| CORS errors | Add your frontend origin to `CORS_ORIGIN` in `backend/.env`. |
| Flutter assets error | Ensure `frontend/assets/images/` exists; run `flutter pub get`. |

See **RUN_LOCAL.md** for more detail.
