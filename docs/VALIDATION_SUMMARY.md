# System Validation Summary

Validated against: **ER (DPR_DESIGN §2)**, **Architecture (DPR_DESIGN §1, ARCHITECTURE.md)**, and **API (DPR_DESIGN §4)**.

## 1. ER / Schema Alignment

| Entity / Relation | Design | Implementation | Status |
|-------------------|--------|-----------------|--------|
| User → Role (1–N) | ✓ | Prisma: User, Role with userId | ✓ |
| User → ServiceProvider (0..1) | ✓ | ServiceProvider.userId @unique | ✓ |
| ServiceProvider → ServiceListing (N) | ✓ | ServiceListing.ownerId | ✓ |
| ServiceListing → Package (N) | ✓ | Package.serviceListingId | ✓ |
| ServiceListing → Booking (N) | ✓ | Booking.serviceId | ✓ |
| Booking → Payment (0..1) | ✓ | Payment.bookingId @unique | ✓ |
| User → Booking (N, as customer) | ✓ | Booking.userId | ✓ |
| ServiceListing → Review (N), User → Review (N) | ✓ | Review.serviceId, userId, bookingId? | ✓ |
| User → SupportTicket (N, requester/assignee) | ✓ | SupportTicket.requesterId, assigneeId | ✓ |
| SupportTicket → TicketReply (N) | ✓ | TicketReply.ticketId | ✓ |
| Room, ExpertSlot, ConsultancyBooking | ✓ | Schema present; Room/ExpertSlot linked to Booking | ✓ |
| Enums: UserRole, ListingType, BookingType, TicketStatus, etc. | ✓ | schema.prisma | ✓ |

**Conclusion:** Schema matches ER; no missing tables for the described flows.

---

## 2. Architecture (DFD / Module Layout)

| Layer | Design | Implementation |
|-------|--------|-----------------|
| Client | Flutter (Web) – JWT + refresh | frontend/lib; ApiClient with Bearer, refresh on 401 |
| API | Express, port 3000, CORS, Helmet, rate limit, Zod | app.ts, middleware |
| Auth | register, login, refresh, logout, send-otp, verify-otp, profile | auth.routes.ts |
| Service | public list, packages, reviews, create, my | service.routes.ts + user-api (GET /services) |
| Booking | create, my, cancel, availability | booking.routes.ts; user-api POST/GET /bookings |
| Payment | create (mock), status, initiate | payment.routes.ts |
| Admin | users, KYC, dashboard, categories, bookings, etc. | admin.routes.ts |
| Support | tickets create/list/get, replies, assign, status, admin-reply | support.routes.ts |
| Data | Prisma → MongoDB | prisma/schema.prisma, DATABASE_URL |

**Conclusion:** Module layout and routing align with the architecture diagram and backend ARCHITECTURE.md.

---

## 3. API vs Design (DPR §4)

| Area | Design | Actual | Notes |
|------|--------|--------|-------|
| Auth | POST /auth/register, login, refresh, logout, send-otp, verify-otp | ✓ All present | |
| Service | GET /service/public | GET /service/public + GET /services (user-api) | Frontend uses GET /services |
| Booking | POST /booking/create, GET /booking/my | POST /booking/create + POST /bookings (user-api), GET /booking/my + GET /bookings/:userId | Frontend uses /bookings |
| Payment | POST /payment/create, GET /payment/:id/status | + POST /payment/initiate; create + status | Initiate before create |
| Review | POST /review, GET /service/:id/reviews | POST /review, GET /service/:serviceId/reviews; user-api POST /reviews | Frontend uses POST /reviews |
| Support | POST/GET /support/tickets, replies, assign, status | ✓ + PATCH admin-reply | |

**Conclusion:** All required endpoints exist; frontend uses user-api paths (/services, /bookings, /reviews) which delegate to the same services.

---

## 4. User Flow: Booking → Payment → Confirmation → Review → Support

| Step | Backend | Frontend |
|------|---------|----------|
| 1. User (auth) | Register, login, profile | RegisterScreen, LoginScreen, token storage |
| 2. Browse | GET /services | listedServicesProvider, BrowseServicesScreen, BookServiceScreen |
| 3. Create booking | POST /bookings → REQUESTED | BookingController.createBooking → POST /bookings |
| 4. Payment | POST /payment/initiate → PENDING_PAYMENT; POST /payment/create → CONFIRMED | **Not in UI** – booking stays REQUESTED until paid via API/Postman |
| 5. My bookings | GET /bookings/:userId | myBookingsProvider, MyBookingsScreen |
| 6. Review (after completed booking) | POST /reviews (bookingId required) | ReviewsScreen: completed bookings only, POST /reviews |
| 7. Support | POST /support/tickets, GET /support/tickets | SupportTicketsScreen: create, list, view + adminReply |

**Gap:** Payment (initiate + create) is not in the Flutter UI; booking remains REQUESTED until payment is done via API. Optional follow-up: add a “Pay” step after booking creation that calls initiate then create (e.g. mock success).

---

## 5. Run Instructions (Stable)

1. **Database:** MongoDB running; `DATABASE_URL` in `backend/.env` (e.g. `mongodb://localhost:27017/eventorganising`).
2. **Backend:** Ensure **no other process** is using port 3000 (or use PORT=3001 and set frontend baseUrl accordingly).
   ```bash
   cd backend && npm install && npx prisma generate && npx prisma db push && npm run seed && npm run dev
   ```
3. **Frontend:** API base URL defaults to `http://localhost:3000`. If backend runs on 3001:
   ```bash
   cd frontend && flutter run -d chrome --dart-define=API_BASE_URL=http://localhost:3001
   ```
   Otherwise: `flutter run -d chrome`
4. **Checks:** `curl http://localhost:3000/health` → 200; `curl http://localhost:3000/services` → JSON array (not "Cannot GET /services"). If you see "Cannot GET /services", stop the process on port 3000 and restart the backend so the correct app (with user-api routes) is running.

---

## 6. Mismatches Fixed / Notes

- **None** requiring schema or API signature changes for the described ER/DFD/architecture.
- **Port 3000:** If an old or different server is bound to 3000, it may not expose `/services`; restart the correct backend or use another port and `API_BASE_URL`.
- **Payment in flow:** Implemented on backend; frontend payment step is optional for a “working system” (booking → confirmation can be done via API).
