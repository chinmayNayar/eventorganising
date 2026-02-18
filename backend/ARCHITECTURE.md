# Backend Architecture

## Overview

```
Frontend → API (Express) → Services → Repositories/ORM (Prisma) → Database
```

- **Controllers**: HTTP only. Validate request, call service, send response. No business logic, no direct DB access.
- **Services**: Business logic. Call repositories (or Prisma where no repository yet) and other services. Return DTOs or domain data.
- **Repositories**: Data access. Wrap Prisma calls per aggregate (User, Booking, etc.). Used by services.
- **DTOs/Types**: Request and response shapes at API boundary (`*.types.ts` or `*.dto.ts` per module).

## Service Boundaries

| Service | Module(s) | Responsibility |
|---------|-----------|----------------|
| **Auth Service** | `auth/` | Register, login, refresh, logout, profile, OTP. Uses auth.repository, refreshToken.service. |
| **Booking Service** | `booking/` | Availability, create booking, get/list/cancel/reschedule/complete. Uses booking.repository, availability.service, coupon.service. |
| **Payment Service** | `payment/` | Initiate payment, confirm payment, status. Uses coupon.service, notification.service. |
| **Support Service** | `support/` | Tickets CRUD, replies, status, assign. Filters internal replies for non-support users in service. |
| **Vendor / Hotel / Expert** | `vendor/`, `hotel/`, `expert/` | Thin layers: vendor bookings, hotel rooms/bookings, expert slots/bookings. Delegate to booking/service services where appropriate. |

## Public / User API

- **user-api**: `GET /services`, `/vendors`, `/hotels`; `POST /bookings`, `GET /bookings/:userId`, `POST /reviews`. Controllers call userApiService (list services/vendors/hotels, list bookings with authz) and booking/review services for mutations.

## Routing (app.ts)

- `/auth` – auth
- `/booking` – booking (includes `GET /availability`)
- `/payment` – payment (`POST /initiate`, `POST /create`, `GET /:id/status`)
- `/service` – service + verification
- `/support` – support
- `/vendor`, `/hotel`, `/expert` – vendor, hotel, expert
- `/admin`, `/review`, `/notification`, `/coupon`, `/dispute` – admin, review, notification, coupon, dispute
- (no prefix) – user-api: `/services`, `/vendors`, `/hotels`, `/bookings`, `/bookings/:userId`, `/reviews`

## Module Layout (example: auth)

- `auth.controller.ts` – handlers only, call auth.service and otp.service
- `auth.service.ts` – register, login, getProfile, refreshTokens, logout; uses auth.repository, refreshToken.service
- `auth.repository.ts` – findUserByEmail, findUserById, createUser (Prisma)
- `auth.types.ts` – RegisterDto, LoginDto, AuthResponseDto, ProfileResponseDto, etc.
- `auth.routes.ts`, `auth.validation.ts`

Build: `npm run build`
