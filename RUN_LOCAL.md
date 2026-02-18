# Run the project locally

See **[README.md](README.md)** for quick start and env config.

## Prerequisites

- **Node.js** 18+ and npm
- **Flutter** SDK
- **MongoDB** (local or Atlas; set `DATABASE_URL` in `backend/.env`)

## 1. Backend

**Important:** Ensure no other app is using port 3000. If something else is bound to 3000, the frontend may get "Cannot GET /services". Stop that process or use `PORT=3001` and set the frontend API base URL to `http://localhost:3001`.

```bash
cd backend
npm install
npx prisma generate
# Sync schema to DB (creates/updates collections)
npx prisma db push
# Seed data (admin, sample services, etc.)
npm run seed
npm run dev
```

Backend runs at **http://localhost:3000** (or `PORT` from `.env`).

- If you see **"Port 3000 is already in use"**, stop the process using port 3000, then run `npm run dev` again.
- **Verify:** http://localhost:3000/health → `{"status":"ok","database":"connected"}`
- **Verify:** http://localhost:3000/services → JSON array of services (if you see "Cannot GET /services", the wrong server is on 3000; restart backend).

## 2. Frontend (Flutter web)

```bash
cd frontend
flutter pub get
flutter run -d chrome
# Or run as web server (no browser): flutter run -d web-server --web-port=8080
```

Frontend runs at **http://localhost:8080** (web-server) or in Chrome.

- API base URL is **http://localhost:3000** by default (see `frontend/lib/core/constants/app_constants.dart`).
- CORS is set in `backend/.env`: `CORS_ORIGIN="http://localhost:3000,http://localhost:8080,http://localhost"`.

## 3. Quick checks

- Backend: `curl http://localhost:3000/health` → `{"status":"ok","database":"connected"}`
- Services: `curl http://localhost:3000/services` → JSON array
- Frontend: open http://localhost:8080 → landing page; use **Browse** then **Book** / **My Bookings** to test flows

## 4. E2E flow test

With the backend running and DB seeded:

```bash
cd backend
npm run e2e:flow
```

This runs: register → login → browse services → book vendor/hotel/expert → admin approve vendor → vendor sees bookings → user sees bookings → add review. If you see `Cannot GET /services`, restart the backend so it loads the latest routes.

## 5. Troubleshooting

| Issue | Fix |
|-------|-----|
| Port already in use | Stop the process on that port or set `PORT=3001` (and use that in frontend if needed). |
| DB connection failed | Start MongoDB; or set `DATABASE_URL` in `backend/.env` (e.g. Atlas). |
| Cannot GET /services | Restart the backend so it loads the latest code (user-api routes). |
| CORS errors in browser | Add your frontend origin to `CORS_ORIGIN` in `backend/.env`. |
| Flutter "assets/images" error | Directory exists at `frontend/assets/images/`; run `flutter pub get` again. |
| E2E "Cannot GET /services" | Restart the backend (stop process on PORT, then `npm run dev`) so user-api routes are loaded. |
