# CarryMate Backend REST API Build Guide

Version: 1.0  
Date: February 25, 2026  
Scope: Production implementation guide for building CarryMate REST API

## 1. Purpose

This document explains how to build a production-ready backend REST API for CarryMate, aligned with:

- Product scope in `docs/PRD.md` (`FR-01` to `FR-14`)
- Quality goals in `docs/PRD.md` (`NFR-01` to `NFR-07`)
- Execution plan in `.kiro/specs/carrymate-analysis/tasks.md`

## 2. API Design Principles

- API-first: backend contracts are stable and versioned.
- Role-safe: sender, traveler, and admin actions are clearly permissioned.
- Transaction-safe: booking and payment workflows are idempotent and concurrency-safe.
- Observable: every request is traceable via request IDs and structured logs.
- Backward compatible: no breaking changes without version bump (`/api/v1` -> `/api/v2`).

## 3. Recommended Backend Stack

- Runtime: Node.js 20+
- Language: TypeScript
- Framework: Fastify or NestJS (Fastify adapter preferred for performance)
- Database: PostgreSQL
- Cache/queues: Redis (rate limiting, jobs, idempotency keys)
- ORM/query layer: Prisma or Drizzle (or SQL-first with Kysely)
- Auth: JWT access token + refresh token rotation
- Payments: Stripe
- Storage: S3-compatible object storage for dispute evidence/attachments
- Observability: OpenTelemetry + Sentry + Prometheus/Grafana

## 4. Suggested Project Structure

```txt
backend/
  src/
    app.ts
    server.ts
    config/
      env.ts
      logger.ts
      security.ts
    common/
      errors/
      middleware/
      validation/
      types/
    modules/
      auth/
      users/
      trips/
      bookings/
      messages/
      notifications/
      reviews/
      payments/
      disputes/
      admin/
    infra/
      db/
      cache/
      queue/
      storage/
    jobs/
      reminders.job.ts
      cleanup.job.ts
  tests/
    unit/
    integration/
    e2e/
  openapi/
    carrymate-v1.yaml
```

## 5. API Standards

## 5.1 Base URL and Versioning

- Base: `/api/v1`
- Versioning strategy: URI-based major versions (`v1`, `v2`)

## 5.2 Content Type

- Request: `application/json`
- Response: `application/json`

## 5.3 Response Envelope

Success:

```json
{
  "data": {},
  "meta": {
    "requestId": "req_abc123",
    "timestamp": "2026-02-25T12:00:00.000Z"
  }
}
```

Error:

```json
{
  "error": {
    "code": "BOOKING_CAPACITY_EXCEEDED",
    "message": "Requested weight exceeds available capacity.",
    "details": {}
  },
  "meta": {
    "requestId": "req_abc123",
    "timestamp": "2026-02-25T12:00:00.000Z"
  }
}
```

## 5.4 Status Codes

- `200` OK
- `201` Created
- `204` No Content
- `400` Bad Request
- `401` Unauthorized
- `403` Forbidden
- `404` Not Found
- `409` Conflict
- `422` Validation Error
- `429` Too Many Requests
- `500` Internal Server Error

## 5.5 Pagination

- Cursor-based pagination for chats, notifications, and search.
- Query params: `?limit=20&cursor=...`
- Response `meta` includes `nextCursor`.

## 5.6 Idempotency

- Required for unsafe POST operations (bookings, payment intents, refunds).
- Header: `Idempotency-Key: <uuid>`

## 6. Authentication and Authorization (`FR-01`, `NFR-03`)

## 6.1 Auth Endpoints

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/password/forgot`
- `POST /auth/password/reset`

## 6.2 Token Model

- Access token TTL: 15 minutes.
- Refresh token TTL: 30 days, rotated on refresh.
- Store hashed refresh token server-side for revocation.

## 6.3 Authorization Model

- Roles: `user`, `admin`
- Resource ownership checks for trip, booking, message, review, dispute access.

## 7. Core Domain and State Models

## 7.1 Trip

- Fields: `id`, `travelerId`, route, dates, `availableWeightKg`, `pricePerKg`, `status`
- Status enum: `active`, `full`, `cancelled`, `completed`

## 7.2 Booking

- Fields: `id`, `tripId`, `senderId`, `travelerId`, `weightKg`, `totalPrice`, `status`
- Status enum: `pending`, `accepted`, `rejected`, `cancelled`, `completed`

## 7.3 Payment

- Status enum: `pending`, `authorized`, `captured`, `failed`, `refunded`

## 7.4 Notification

- Types: `booking_request`, `booking_accepted`, `booking_rejected`, `booking_completed`, `booking_cancelled`, `new_message`, `review_received`, `trip_reminder`

## 8. REST Endpoint Catalog

## 8.1 Users/Profile (`FR-02`, `FR-03`)

- `GET /me`
- `PATCH /me`
- `GET /users/:userId`
- `GET /users/:userId/reviews`

## 8.2 Trips (`FR-04`, `FR-05`, `FR-06`, `FR-07`)

- `POST /trips`
- `GET /trips` (search/filter/sort/pagination)
- `GET /trips/:tripId`
- `PATCH /trips/:tripId`
- `POST /trips/:tripId/cancel`
- `GET /me/trips`

Example search:

`GET /trips?origin=NYC&destination=LAX&dateFrom=2026-03-01&dateTo=2026-03-15&minPrice=5&maxPrice=20&sort=departureDate:asc`

## 8.3 Bookings (`FR-08`)

- `POST /trips/:tripId/bookings`
- `GET /me/bookings`
- `GET /bookings/:bookingId`
- `POST /bookings/:bookingId/accept`
- `POST /bookings/:bookingId/reject`
- `POST /bookings/:bookingId/cancel`
- `POST /bookings/:bookingId/complete`

## 8.4 Messages (`FR-09`)

- `GET /bookings/:bookingId/messages`
- `POST /bookings/:bookingId/messages`
- `POST /bookings/:bookingId/messages/read`

## 8.5 Notifications (`FR-10`)

- `GET /notifications`
- `POST /notifications/:notificationId/read`
- `POST /notifications/read-all`

## 8.6 Reviews (`FR-11`)

- `POST /bookings/:bookingId/reviews`
- `GET /users/:userId/reviews`

## 8.7 Payments (`FR-12`)

- `POST /bookings/:bookingId/payment-intents`
- `POST /payments/webhooks/stripe`
- `POST /bookings/:bookingId/refunds`

## 8.8 Disputes and Support (`FR-13`)

- `POST /bookings/:bookingId/disputes`
- `GET /me/disputes`
- `GET /disputes/:disputeId`
- `POST /disputes/:disputeId/evidence`
- `POST /disputes/:disputeId/resolve` (admin only)

## 8.9 Admin and Risk (`FR-14`)

- `GET /admin/reports`
- `POST /admin/reports/:reportId/action`
- `GET /admin/metrics`
- `POST /admin/users/:userId/suspend`

## 9. Critical Business Rules (Must Enforce Server-Side)

- User cannot book own trip.
- Booking weight must be positive and <= remaining capacity.
- Remaining capacity considers `pending` + `accepted` bookings.
- Only traveler can accept/reject booking.
- Only booking participants can access chat/messages.
- Reviews allowed only for completed bookings and one review per side.
- Cancellation and refund rules must follow policy windows.

## 10. Concurrency, Consistency, and Transactions (`NFR-02`)

- Use DB transactions for booking state transitions.
- Lock trip capacity row with `SELECT ... FOR UPDATE` (or equivalent).
- Perform capacity check and booking insert atomically.
- Use idempotency table for mutating endpoints.
- Use outbox pattern for notification/event publication.

## 11. Validation and Error Handling (`NFR-06`)

- Validate all request payloads with schema validators (Zod/Joi).
- Reject invalid state transitions with `409 Conflict`.
- Return stable error codes for client handling.
- Never expose internal stack traces in client-facing responses.

## 12. Security Checklist (`NFR-03`, `NFR-07`)

- Enforce HTTPS and secure headers.
- Hash passwords with Argon2 or bcrypt.
- Rotate and revoke refresh tokens.
- Apply route-level rate limits and IP throttling.
- Add brute-force protection for auth endpoints.
- Scan and sanitize file uploads.
- Store secrets in environment manager, never in source control.
- Maintain audit logs for admin and sensitive actions.

## 13. Performance and Scalability (`NFR-01`)

- Add indexes for search and booking query patterns.
- Cache hot read endpoints with short TTL.
- Use background jobs for reminders/notifications.
- Keep p95 endpoint latency targets by endpoint class.

## 14. Observability (`NFR-05`)

- Add request ID middleware.
- Emit structured JSON logs.
- Instrument key spans with OpenTelemetry.
- Create alerts for error rate spikes, latency regressions, payment webhook failures, and queue backlog growth.

## 15. Testing Strategy (`NFR-06`)

## 15.1 Unit Tests

- Validators, state machine transitions, policy checks.

## 15.2 Integration Tests

- Booking concurrency safety.
- Payment webhook handling.
- Role and ownership authorization.

## 15.3 Contract Tests

- OpenAPI request/response compatibility.

## 15.4 E2E Tests

- Sender journey and traveler journey against staging backend.

## 16. OpenAPI and SDK Generation

- Maintain `openapi/carrymate-v1.yaml` as source of truth.
- Generate typed API clients for frontend from OpenAPI.
- Fail CI if handlers diverge from OpenAPI contract.

## 17. CI/CD Pipeline Requirements

- `lint` -> `typecheck` -> `unit` -> `integration` -> `contract` -> `build`
- Deploy to staging first.
- Run smoke tests against staging.
- Promote to production only on green checks and approval gate.

## 18. Implementation Order (Practical Build Sequence)

1. Auth + user/profile module.
2. Trips module and search API.
3. Booking module with transactional capacity checks.
4. Messaging and notifications.
5. Reviews and reputation aggregation.
6. Payments and refunds.
7. Disputes and admin moderation.
8. Observability, hardening, and launch checks.

## 19. Launch Readiness Checklist

- [ ] All endpoints documented in OpenAPI.
- [ ] RBAC/ownership checks tested.
- [ ] Booking concurrency tests pass.
- [ ] Payment and refund flows pass UAT.
- [ ] Security and rate limits verified.
- [ ] Alerts and runbooks ready.
- [ ] Rollback procedure tested.

## 20. Backend Definition of Done

- API supports all `FR-01` to `FR-14`.
- Meets `NFR-01` to `NFR-07` targets and quality gates.
- Contracts are versioned, tested, and monitored in production.
