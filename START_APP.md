# Event & Family Services Booking Platform — How to Start

## Prerequisites

- **Node.js** 18+ and npm
- **MongoDB** (local or remote connection string)
- **Flutter** 3.2+ (for frontend)

## 1. Database (MongoDB)

Ensure MongoDB is running and you have a connection URL.

**macOS (Homebrew):**
```bash
brew services start mongodb-community
```

**Or use a cloud MongoDB (e.g. Atlas):** set `DATABASE_URL` in backend `.env`.

## 2. Backend

```bash
cd backend

# Install dependencies
npm install

# Copy env and set variables
cp env.example .env
# Edit .env: DATABASE_URL, JWT_SECRET (min 32 chars), optional PORT, CORS_ORIGIN

# Generate Prisma client and apply schema
npx prisma generate
npx prisma db push

# Seed (admin, provider, support users)
npm run seed

# Run backend
npm run dev
```

Backend runs at **http://localhost:3000**.

- Health: http://localhost:3000/health  
- Default admin: `admin@example.com` / `Pass@1234`  
- Support: `support@example.com` / `Pass@1234`  
- Provider: `provider@example.com` / `Pass@1234`

## 3. Frontend (Flutter)

```bash
cd frontend

# Get packages
flutter pub get

# Run (pick one)
flutter run -d chrome    # Web
flutter run -d macos     # macOS
flutter run -d ios       # iOS Simulator
```

Frontend uses **http://localhost:3000** for API in debug mode (see `lib/core/constants/app_constants.dart`).

## 4. Quick Test

1. Open app in browser (or simulator).
2. Register or log in as admin.
3. Browse services: GET `/service/public` (optional: `?listingType=EVENT_VENUE&search=...`).
4. Create a booking (user), then create payment (mock).
5. Admin: http://localhost:3000/admin/dashboard (with admin JWT).

## 5. Main API Endpoints

| Area        | Method | Path | Description |
|------------|--------|------|-------------|
| Auth       | POST   | /auth/register | Register |
| Auth       | POST   | /auth/login | Login |
| Auth       | POST   | /auth/send-otp | Send OTP |
| Auth       | POST   | /auth/verify-otp | Verify OTP |
| Auth       | GET    | /auth/profile | Current user (auth) |
| Service    | GET    | /service/public | List published (query: listingType, categoryId, location, minPrice, maxPrice, search) |
| Service    | GET    | /service/:id/packages | Packages for comparison |
| Service    | GET    | /service/:id/reviews | Reviews |
| Booking    | POST   | /booking/create | Create (body: serviceId, optional packageId, couponCode, bookingType, scheduledDate, ...) |
| Booking    | GET    | /booking/my | My bookings |
| Booking    | PATCH  | /booking/:id/cancel | Cancel |
| Booking    | PATCH  | /booking/:id/reschedule | Reschedule |
| Payment    | POST   | /payment/create | Create payment (mock) |
| Review     | POST   | /review | Add review |
| Coupon     | POST   | /coupon/validate | Validate code (body: code, amount) |
| Dispute    | POST   | /dispute | Create dispute |
| Dispute    | GET    | /dispute/my | My disputes |
| Notification | GET   | /notification | My notifications |
| Support    | POST   | /support/tickets | Create ticket |
| Admin      | GET    | /admin/dashboard | Dashboard (vendor approval, commissions, disputes, reports) |
| Admin      | GET    | /admin/bookings | All bookings |
| Admin      | GET    | /admin/commissions | Commission tracking |
| Admin      | GET    | /admin/reports | Reports |
| Admin      | GET    | /admin/kyc-pending | Vendors pending KYC |
| Admin      | GET    | /admin/coupons | List coupons; POST/PATCH/DELETE for CRUD |

## 6. Troubleshooting

- **Backend won’t start:** Check `.env` (DATABASE_URL, JWT_SECRET). Run `npx prisma db push` again.
- **"Cannot GET /services":** Free port 3000 and restart backend, or use `PORT=3001` and `API_BASE_URL=http://localhost:3001` for Flutter.
- **401 on API:** Log in again; token may have expired.
- **CORS:** In backend `.env` set `CORS_ORIGIN` to your frontend origin (e.g. http://localhost:PORT).
- **Flutter:** Run `flutter clean && flutter pub get` if dependencies or build are broken.
