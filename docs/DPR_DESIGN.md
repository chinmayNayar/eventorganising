# Event & Family Services Online Booking Platform — Design Document

## 1. Full System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                                 │
│  Flutter Web (SPA) — Customers | Vendors | Hotels | Experts/Mentors | Admin | Support     │
│  Auth: JWT (access + refresh) + OTP/Email verification                                   │
└─────────────────────────────────────────────────────────────────────────────────────────┘
                    │ HTTPS (REST API)
                    ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              API GATEWAY / BACKEND                                        │
│  Express.js (Node) — Port 3000                                                           │
│  • Rate limiting    • CORS    • Helmet    • Request validation (Zod)                    │
│  • JWT auth middleware    • Role-based access (RBAC)                                     │
└─────────────────────────────────────────────────────────────────────────────────────────┘
                    │
        ┌───────────┼───────────┬───────────┬───────────┬───────────┐
        ▼           ▼           ▼           ▼           ▼           ▼
┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐ ┌───────────┐
│   Auth    │ │  Service  │ │  Booking  │ │  Payment  │ │   Admin   │ │  Support  │
│  Module   │ │  Module   │ │  Module   │ │  Module   │ │  Module   │ │  (Tickets) │
│           │ │           │ │           │ │           │ │           │ │  Module   │
│ JWT+OTP   │ │ Vendors   │ │ Events    │ │ Mock GW   │ │ Users     │ │ Create    │
│ Register  │ │ Hotels    │ │ Hotels    │ │ Record    │ │ KYC       │ │ Reply     │
│ Login     │ │ Experts   │ │ Consult.  │ │ Status    │ │ Categories│ │ Assign    │
│ Refresh   │ │ Packages  │ │ Packages  │ │ Refunds   │ │ Reports   │ │ Close     │
└───────────┘ └───────────┘ └───────────┘ └───────────┘ └───────────┘ └───────────┘
        │           │           │           │           │           │
        └───────────┴───────────┴───────────┴───────────┴───────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                              DATA LAYER                                                   │
│  Prisma ORM  ◄──►  MongoDB (single database, relation-style documents)                   │
│  Indexes on: userId, serviceId, bookingId, status, role, createdAt                       │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### Role-to-Feature Mapping

| Role            | Dashboard / Capabilities |
|-----------------|---------------------------|
| **Customer**    | Browse listings, compare packages, book (event/hotel/consultation), pay, review, raise tickets |
| **Vendor**      | Manage event/venue listings, set packages/pricing, view bookings & earnings, KYC, respond to reviews |
| **Hotel/Resort**| Same as Vendor + room types, inventory, stay bookings |
| **Expert/Mentor**| Manage consultation offerings, set slots, accept consultation bookings, earnings |
| **Admin**       | Users, vendors, KYC approval, categories, listings moderation, payments, reports, system config |
| **Support**     | View/assign/reply/close tickets, canned responses, SLA view |

---

## 2. Database Schema Design

### 2.1 Entity Relationship Overview

- **User** (1) ──► (N) **Role** — one user, many roles (e.g. USER + VENDOR).
- **User** (1) ──► (0..1) **ServiceProvider** — vendor/hotel/expert profile (KYC, status).
- **ServiceProvider** (1) ──► (N) **ServiceListing** — each listing has type: EVENT_VENUE | HOTEL_RESORT | CONSULTATION.
- **ServiceListing** (1) ──► (N) **Package** — packages for comparison (Basic, Premium, etc.).
- **ServiceListing** (1) ──► (N) **Booking** — bookings; **Booking** has type: EVENT | HOTEL_STAY | CONSULTATION.
- **Booking** (1) ──► (0..1) **Payment** — one payment per booking (with optional refunds later).
- **User** (1) ──► (N) **Booking** (as customer).
- **ServiceListing** (1) ──► (N) **Review**; **User** (1) ──► (N) **Review**.
- **User** (1) ──► (N) **SupportTicket** (as requester); **User** (1) ──► (N) **SupportTicket** (as assignee).
- **SupportTicket** (1) ──► (N) **TicketReply**.

Existing models (User, Role, ServiceProvider, ServiceListing, Booking, Payment, Review, VerificationAssignment, ManagerAssignment, NodalOfficerAssignment, NodalOfficerRecommendation, ServiceCategory, RefreshToken) are retained and extended as below.

### 2.2 New / Extended Enums

```prisma
enum UserRole {
  USER           // Customer
  VENDOR         // Event/Venue vendor
  HOTEL          // Hotel/Resort
  EXPERT_MENTOR  // Expert/Mentor for consultations
  MANAGER
  ADMIN
  NODAL_OFFICER
  SUPPORT        // Support team
}

enum ListingType {
  EVENT_VENUE
  HOTEL_RESORT
  CONSULTATION
}

enum BookingType {
  EVENT
  HOTEL_STAY
  CONSULTATION
}

enum TicketStatus {
  OPEN
  IN_PROGRESS
  WAITING_CUSTOMER
  RESOLVED
  CLOSED
}

enum TicketPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}
```

### 2.3 New / Modified Models

**User** — add: `emailVerified Boolean @default(false)`, `otpCode String?`, `otpExpiresAt DateTime?` (or separate OtpVerification table).

**ServiceProvider** — add: `kycStatus KycStatus @default(PENDING)`, `vendorType VendorType?` (EVENT_VENUE | HOTEL_RESORT | EXPERT_MENTOR), `businessName String?`, `documents Json?` (array of {type, url}).

**ServiceListing** — add: `listingType ListingType`, `categoryId String?`, `packages Package[]`, optional `slotDurationMinutes Int?` for consultations, `roomTypes Json?` for hotels.

**Package** (new) — id, serviceListingId, name, description, price, currency, features (Json array), displayOrder, isActive.

**Booking** — add: `bookingType BookingType`, `packageId String?`, `checkIn DateTime?`, `checkOut DateTime?` (for hotel), `slotStart DateTime?`, `slotEnd DateTime?` (for consultation), `guests Int?`, `metadata Json?`.

**Payment** — add: `gateway String?` (e.g. "mock"), `transactionId String?`, `currency String @default("INR")`, `refundAmount Float?`, `refundedAt DateTime?`.

**Review** — keep; ensure serviceId + userId + bookingId (optional) for “verified” badge later.

**SupportTicket** (new) — id, requesterId, assigneeId?, subject, description, status, priority, category?, createdAt, updatedAt, closedAt?.

**TicketReply** (new) — id, ticketId, userId, message, isInternal Boolean (support-only), createdAt.

**OtpVerification** (new) — id, email, otp, expiresAt, used Boolean, createdAt.

### 2.4 Indexes (for MongoDB via Prisma)

- User: email (unique), emailVerified.
- ServiceListing: ownerId, status, listingType, categoryId, publishedAt.
- Booking: userId, serviceId, status, bookingType, scheduledDate.
- Payment: bookingId (unique), status.
- SupportTicket: requesterId, assigneeId, status, createdAt.
- Package: serviceListingId, isActive.

---

## 3. Folder Structure

### 3.1 Backend (Node/Express)

```
backend/
├── prisma/
│   ├── schema.prisma          # Full schema (existing + new models)
│   ├── seed.ts                # Seed admin, roles, sample data
│   └── migrations/
├── src/
│   ├── server.ts
│   ├── app.ts
│   ├── config/
│   │   ├── env.ts
│   │   └── logger.ts
│   ├── middleware/
│   │   ├── authMiddleware.ts
│   │   ├── errorHandler.ts
│   │   ├── rateLimiter.ts
│   │   └── validation.ts
│   ├── modules/
│   │   ├── auth/              # register, login, refresh, logout, send-otp, verify-otp
│   │   ├── service/           # CRUD listings, packages, by type (vendor/hotel/expert)
│   │   ├── verification/     # existing verification workflow
│   │   ├── booking/           # create, list, cancel; event/hotel/consultation
│   │   ├── payment/           # create (mock), status, webhook placeholder
│   │   ├── review/            # create, list by service, moderate
│   │   ├── admin/             # users, KYC, categories, reports, config
│   │   └── support/           # tickets: create, list, reply, assign, close
│   └── utils/
│       ├── roles.ts
│       └── paymentMock.ts
└── package.json
```

### 3.2 Frontend (Flutter)

```
frontend/lib/
├── main.dart
├── app.dart
├── config/
│   ├── router.dart
│   ├── theme.dart
│   └── environment.dart
├── core/
│   ├── constants/
│   ├── errors/
│   ├── network/
│   └── storage/
├── domain/
│   ├── entities/    # User, ServiceListing, Package, Booking, Payment, Review, Ticket, etc.
│   ├── repositories/
│   └── usecases/
├── data/
│   ├── sources/
│   ├── models/
│   └── repositories/
└── presentation/
    ├── controllers/
    ├── providers/
    ├── screens/
    │   ├── auth/
    │   ├── customer/     # Browse, compare packages, book, my bookings, reviews
    │   ├── vendor/       # Dashboard, listings, packages, bookings, earnings
    │   ├── hotel/        # Same as vendor + room types / inventory
    │   ├── expert/       # Dashboard, consultation slots, bookings
    │   ├── admin/        # Full admin panel
    │   └── support/      # Ticket list, detail, reply, assign
    └── widgets/
```

---

## 4. API Endpoints Summary

| Area      | Method | Path | Who | Description |
|-----------|--------|------|-----|-------------|
| Auth      | POST   | /auth/register | Public | Register (optional OTP verify) |
| Auth      | POST   | /auth/login | Public | Login (JWT) |
| Auth      | POST   | /auth/send-otp | Public | Send OTP to email |
| Auth      | POST   | /auth/verify-otp | Public | Verify OTP, set emailVerified |
| Auth      | POST   | /auth/refresh | Public | Refresh access token |
| Auth      | POST   | /auth/logout | User | Logout |
| Service   | GET    | /service/public | Public | List published (filter by type, category) |
| Service   | GET    | /service/:id/packages | Public | Packages for comparison |
| Service   | POST   | /service/create | Vendor/Hotel/Expert | Create listing |
| Service   | GET    | /service/my | Vendor/Hotel/Expert | My listings |
| Booking   | POST   | /booking/create | User | Create (event/hotel/consultation) |
| Booking   | GET    | /booking/my | User | My bookings |
| Booking   | PATCH  | /booking/:id/cancel | User/Vendor | Cancel |
| Payment   | POST   | /payment/create | User | Create payment (mock) for booking |
| Payment   | GET    | /payment/:id/status | User | Payment status |
| Review    | POST   | /review | User | Add review (after booking) |
| Review    | GET    | /service/:id/reviews | Public | List reviews |
| Admin     | GET    | /admin/users | Admin | List users |
| Admin     | GET    | /admin/kyc-pending | Admin | Pending KYC |
| Admin     | POST   | /admin/kyc/:id/approve | Admin | Approve KYC |
| Admin     | GET    | /admin/dashboard | Admin | Stats |
| Support   | POST   | /support/tickets | User | Create ticket |
| Support   | GET    | /support/tickets | User/Support | List (own vs all) |
| Support   | GET    | /support/tickets/:id | User/Support | Ticket detail + replies |
| Support   | POST   | /support/tickets/:id/replies | User/Support | Reply |
| Support   | PATCH  | /support/tickets/:id/assign | Support | Assign |
| Support   | PATCH  | /support/tickets/:id/status | Support | Update status |

---

## 5. Implementation Order

1. **Schema** — Extend Prisma (enums, Package, SupportTicket, TicketReply, OtpVerification; extend User, ServiceProvider, ServiceListing, Booking, Payment).
2. **Auth** — OTP send/verify, emailVerified, optional login with OTP.
3. **Service** — ListingType, packages CRUD, public list with filters.
4. **Booking** — bookingType, packageId, hotel/consultation fields; create/list/cancel.
5. **Payment** — Mock gateway, create + status.
6. **Review** — Already present; ensure create/list and RBAC.
7. **KYC** — Extend provider profile; admin approve/reject.
8. **Support** — Tickets + replies, assign, status.
9. **Admin** — Dashboard, KYC, users, categories (existing), reports.
10. **Frontend** — Role-based dashboards, booking flows, package comparison, support UI, admin panel.

This document is the single source of truth for the DPR implementation. Any missing DPR requirement should be added here before coding.

---

## 6. Implementation Status (Backend)

### Done
- **Schema**: Extended Prisma with `ListingType`, `BookingType`, `TicketStatus`, `TicketPriority`, `KycStatus`, `VendorType`; added `Package`, `OtpVerification`, `SupportTicket`, `TicketReply`; extended `User` (emailVerified), `ServiceProvider` (kycStatus, vendorType, businessName, documents), `ServiceListing` (listingType, categoryId, slotDurationMinutes, roomTypes), `Booking` (bookingType, packageId, checkIn/checkOut, slotStart/slotEnd, guests, metadata), `Payment` (gateway, transactionId, currency, refund fields).
- **Auth**: JWT + refresh; `POST /auth/send-otp`, `POST /auth/verify-otp`; `GET /auth/profile`; register accepts all roles (USER, VENDOR, HOTEL, EXPERT_MENTOR, etc.).
- **Service**: `listingType`, `categoryId`, packages; `GET /service/:serviceId/packages`, `POST /service/packages`; `GET /service/:serviceId/reviews`.
- **Booking**: `POST /booking/create` (bookingType, packageId, checkIn/checkOut, slotStart/slotEnd, guests); `GET /booking/my`, `PATCH /booking/:id/cancel`.
- **Payment**: Mock gateway; `POST /payment/create`, `GET /payment/:id/status`.
- **Review**: `POST /review` (create), `GET /service/:serviceId/reviews` (list).
- **Support**: `POST /support/tickets`, `GET /support/tickets`, `GET /support/tickets/:id`, `POST /support/tickets/:id/replies`, `PATCH /support/tickets/:id/status`, `PATCH /support/tickets/:id/assign` (SUPPORT/ADMIN).
- **Admin**: `GET /admin/kyc-pending`, `POST /admin/kyc/:id/approve`, `POST /admin/kyc/:id/reject`.
- **Seed**: Support user (`support@example.com` / Pass@1234), provider with kycStatus APPROVED.

### Frontend (pending)
- Role-based dashboards (Customer, Vendor, Hotel, Expert, Admin, Support).
- Package comparison UI, booking flows for event/hotel/consultation.
- Support ticket list/detail/reply/assign UI.
- Admin KYC approval UI.
- OTP verification flow in login/register.
