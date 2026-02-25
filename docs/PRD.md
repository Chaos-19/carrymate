# CarryMate Product Requirements Document (PRD)

Version: 1.0  
Date: February 25, 2026  
Document Owner: Product + Engineering

## 1. Purpose

CarryMate is a marketplace that connects people who are traveling with people who need lightweight package delivery. This PRD defines the final, production-ready product scope, quality bar, and release goals.

## 2. Product Vision

Build the most trusted and efficient person-to-person travel-delivery platform for small, non-restricted items.

## 3. Problem Statement

Users currently struggle with:

- Expensive and slow traditional shipping for small items.
- Low trust and poor communication in informal delivery arrangements.
- Weak end-to-end visibility from booking request to final handoff.

CarryMate solves this by combining trusted profiles, route discovery, booking workflows, and in-app coordination.

## 4. Personas

## 4.1 Sender

- Wants: fast, affordable delivery.
- Needs: confidence in traveler reliability, easy tracking, clear status updates.

## 4.2 Traveler

- Wants: monetize spare luggage capacity safely.
- Needs: clear request management, sender trust signals, simple communication.

## 4.3 Operations/Admin

- Wants: healthy marketplace and low fraud/dispute rate.
- Needs: moderation, observability, dispute tools, policy enforcement.

## 5. Product Goals

- Reach high booking conversion from search to request.
- Maintain strong completion rates for accepted bookings.
- Keep cancellation and dispute rates low.
- Provide a clean, mobile-first experience with strong trust UX.

## 6. Non-Goals (v1)

- Full native mobile apps.
- Broad internationalization and multi-currency support.
- Advanced AI route optimization.

## 7. Final Production Scope

- Authentication and account lifecycle.
- Profile management and trust indicators.
- Trip posting and management.
- Search and discovery with filters.
- Booking lifecycle and status transitions.
- Booking-scoped chat and coordination.
- In-app notification center and unread badges.
- Reviews and reputation updates.
- Payments and refunds.
- Disputes and support operations.
- Admin moderation and analytics surfaces.

## 8. Functional Requirements

`FR-01 Authentication and Session`

- Users can sign up, sign in, sign out, reset password, and maintain valid sessions.

`FR-02 Account Profile`

- Users can create/update profile information and see account stats.

`FR-03 Trust Signals`

- Verification status and rating indicators are visible where decisions happen.

`FR-04 Trip Posting`

- Travelers can create trips with route, dates, capacity, and price.

`FR-05 Trip Management`

- Travelers can view, cancel, and manage lifecycle status of trips.

`FR-06 Search and Discovery`

- Senders can search by route/date and refine with filters.

`FR-07 Trip Detail Experience`

- Users can view route, pricing, capacity, traveler summary, and recent reviews.

`FR-08 Booking Workflow`

- Senders can request bookings.
- Travelers can accept/reject requests.
- Both parties can cancel within policy boundaries.
- Completed deliveries transition to a closed state.

`FR-09 Messaging`

- Booking participants can exchange messages in a dedicated thread.

`FR-10 Notifications`

- Users receive actionable notifications for booking, messaging, and review events.

`FR-11 Reviews and Reputation`

- Users can leave one review per completed booking side.

`FR-12 Payments`

- Payment authorization, capture, and refund workflows are supported.

`FR-13 Support and Disputes`

- Users can file disputes, submit evidence, and receive resolution outcomes.

`FR-14 Admin and Risk Controls`

- Admins can review reports, moderate activity, and monitor platform health.

## 9. Non-Functional Requirements

`NFR-01 Performance`

- Core pages load quickly on mid-tier mobile networks.

`NFR-02 Reliability`

- Platform meets target uptime and graceful degradation standards.

`NFR-03 Security`

- Baseline OWASP controls, secure auth flows, and abuse protections are enforced.

`NFR-04 Accessibility`

- WCAG 2.1 AA support across critical user journeys.

`NFR-05 Observability`

- Structured logs, error tracking, metrics, and alerting are active.

`NFR-06 Quality`

- Critical journeys are covered by automated tests and release gates.

`NFR-07 Privacy and Compliance`

- Privacy policy flows, consent handling, and account data controls are available.

## 10. Success Metrics

- Search-to-request conversion rate.
- Request acceptance rate.
- Acceptance-to-completion rate.
- Median response time to booking requests.
- Median response time to chat messages.
- Dispute rate and dispute resolution time.
- Crash-free session rate and app error rate.

## 11. Risks and Dependencies

- Payment partner readiness and settlement policies.
- Support team operating model and escalation SLAs.
- Moderation rules and policy clarity.
- Insufficient instrumentation causing low decision confidence.

## 12. Release Milestones

- Milestone A: Foundation hardening and quality gates.
- Milestone B: Core marketplace workflows completion.
- Milestone C: Trust, safety, and payment completion.
- Milestone D: Scale, reliability, and production launch readiness.

## 13. Production Definition of Done

- All `FR-01` to `FR-14` delivered.
- All `NFR-01` to `NFR-07` validated.
- Critical user journeys pass automated test gates.
- Monitoring/alerting and runbooks are in place.
- Incident rollback process is validated.
