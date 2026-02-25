# CarryMate Software Documentation

Version: 1.0  
Date: February 25, 2026  
Scope: Production-ready technical documentation (backend-agnostic)

## 1. Overview

CarryMate is a mobile-first web application that supports two user roles:

- Sender: discovers trips and books delivery capacity.
- Traveler: posts trips and manages incoming booking requests.

The current app is a React + TypeScript + Vite frontend with route-based workflows, reusable UI primitives, and a dark glass design system.

## 2. System Architecture

## 2.1 Frontend Architecture

- Application type: Single Page Application.
- Routing: route-level page components with protected/public separation.
- State model:
- Global auth/session state via context.
- Local page state for form workflows and async UI loading states.
- Reusable hooks for notification state.

## 2.2 Architectural Principles

- Mobile-first UX first, desktop as centered shell.
- Clear route ownership by feature page.
- Shared component primitives for consistency.
- Feature-focused modules with strict responsibility boundaries.

## 3. Codebase Map

## 3.1 Entry and App Shell

- `src/main.tsx`: app bootstrapping and providers.
- `src/App.tsx`: route configuration, protected routing, and layout shell.

## 3.2 Contexts and Hooks

- `src/contexts/AuthContext.tsx`: authentication/session state and account actions.
- `src/hooks/useNotifications.ts`: notifications list, unread count, mark-read actions.

## 3.3 Page Modules

- `src/pages/HomePage.tsx`: dashboard and sender/traveler mode switch.
- `src/pages/SearchPage.tsx`: trip discovery and filters.
- `src/pages/TripDetailsPage.tsx`: trip + traveler detail and booking CTA.
- `src/pages/BookingRequestPage.tsx`: request form and preflight checks.
- `src/pages/MyTripsPage.tsx`: traveler trip management.
- `src/pages/MyBookingsPage.tsx`: sender booking management.
- `src/pages/ChatListPage.tsx`: chat thread index.
- `src/pages/ChatDetailPage.tsx`: booking-specific conversation and status actions.
- `src/pages/NotificationsPage.tsx`: grouped notifications with deep links.
- `src/pages/ProfilePage.tsx`: profile summary/edit actions.
- `src/pages/LoginPage.tsx`, `src/pages/SignupPage.tsx`, `src/pages/AuthCallbackPage.tsx`: auth flow views.

## 3.4 Shared Components

- Layout/navigation: `Header`, `BottomNav`, `BackgroundOrbs`.
- Core UI: `GlassCard`, `GradientButton`, `Input`, `TextArea`, `Avatar`.
- Status/feedback: `StatusBadge`, `StarRating`, `LoadingScreen`, `EmptyState`, `ErrorBoundary`.

## 3.5 Styling and Theme

- Tailwind configuration in `tailwind.config.js`.
- Global styles and component utility classes in `src/index.css`.
- Theme direction: dark glass, trust-accent teal, gradient primary actions.

## 4. Route and Navigation Specification

## 4.1 Public Routes

- `/login`
- `/signup`
- `/auth/callback`

## 4.2 Protected Routes

- `/`
- `/search`
- `/trip/:id`
- `/post`
- `/booking/:tripId`
- `/my-trips`
- `/my-bookings`
- `/chat`
- `/chat/:bookingId`
- `/notifications`
- `/profile`

## 5. Domain Model (Conceptual)

## 5.1 UserProfile

- Identity fields, trust flags, ratings, and summary counters.

## 5.2 Trip

- Traveler-owned route offer with schedule, capacity, and pricing.

## 5.3 Booking

- Sender request against a trip with requested weight, amount, and lifecycle status.

## 5.4 Message

- Booking-scoped message exchanged between sender and traveler.

## 5.5 Notification

- Event message with action metadata for navigation.

## 5.6 Review

- Post-completion rating and optional comment affecting reputation.

## 6. Core User Flows

## 6.1 Sender Flow

- Login -> Search -> Trip Detail -> Booking Request -> Chat -> Completion -> Review.

## 6.2 Traveler Flow

- Login -> Post Trip -> Incoming Request -> Accept/Reject -> Chat -> Mark Completed.

## 6.3 Shared Flows

- Notifications deep-link into actionable screens.
- Profile provides trust and history context.

## 7. Production Engineering Requirements

## 7.1 Type and Code Quality

- Enable strict TypeScript in app config.
- Remove permissive `any` usage in feature modules.
- Enforce lint rules with CI blocking on errors.

## 7.2 Error Handling

- User-safe error surfaces only.
- Centralized error mapping by domain.
- No raw stack traces in production UI.

## 7.3 Security Baseline

- Strong auth/session controls.
- Role-aware access checks for all privileged actions.
- Input validation and output encoding across all user content.
- Rate limiting and abuse-protection strategies.

## 7.4 Performance Baseline

- Route-level code splitting.
- Query/result pagination for lists.
- Efficient rendering in chat and notifications.
- Asset optimization and lazy-loading where appropriate.

## 7.5 Accessibility Baseline

- Keyboard navigation complete for all primary journeys.
- Visible focus states.
- Label coverage for all form fields.
- Screen-reader-friendly semantics for status changes.

## 8. Testing Strategy

## 8.1 Unit Tests

- Validation logic, status transitions, utility formatting functions.

## 8.2 Integration Tests

- Booking lifecycle transitions.
- Notification triggers and read-state behavior.
- Review eligibility and duplication prevention.

## 8.3 End-to-End Tests

- Sender full journey.
- Traveler full journey.
- Auth and guarded route behavior.

## 8.4 Release Blocking Test Matrix

- Smoke tests for all protected routes.
- Booking/chat/notification critical path green.
- No critical or high severity regressions open.

## 9. CI/CD and Release Process

## 9.1 CI Required Gates

- Lint
- Typecheck
- Unit tests
- Integration tests
- E2E smoke tests
- Security/dependency checks

## 9.2 CD Strategy

- Environment promotion: dev -> staging -> production.
- Staged rollout with fast rollback path.
- Post-deploy health verification checklist.

## 10. Observability and Operations

## 10.1 Observability

- Structured logs by feature module.
- Error tracking with release correlation.
- Metrics for response time, error rate, and key conversion funnels.

## 10.2 Runbooks

- Incident severity model.
- On-call escalation paths.
- Rollback execution checklist.
- Post-incident review template and SLA targets.

## 11. Documentation Standards

- Keep product requirements in `docs/PRD.md`.
- Keep technical standards and architecture in this document.
- Keep backend implementation guidance in `docs/BACKEND_REST_API_GUIDE.md`.
- Keep execution status in `.kiro/specs/carrymate-analysis/tasks.md`.
- Update these documents together when major scope changes occur.
