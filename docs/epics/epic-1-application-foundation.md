# Epic 1: Application Foundation

**Goal:** The patterns every feature needs exist, proven by one thin slice from UI to database.

**Not included:** Sign-in, organisations, accounting, and the items [deferred to the accounting epics](README.md#deferred-to-the-accounting-epics).

## Database

| Story | Accepted when |
|---|---|
| **E1-1. Migrations** | A separate command migrates an empty database using the migration role. The API never migrates |
| **E1-2. Database roles** | Application and platform roles have only the access in architecture section 7. The API refuses to start with an over-privileged role |
| **E1-3. Tenant isolation** | Each transaction sets its tenant context. A reusable RLS pattern, tested on a test-only table, blocks cross-tenant reads, writes and references. No context means no rows, and context never leaks between requests |
| **E1-4. Isolation check** | CI fails if a tenant table lacks `org_id` or forced RLS |
| **E1-5. Upgrade check** | CI tests migrating from the previous release's schema |

## API

| Story | Accepted when |
|---|---|
| **E1-6. Contracts** | Routes under `/v1` validate shared schemas, which also generate OpenAPI and the typed web client |
| **E1-7. Deny by default** | A route is refused unless it declares a permission or is marked public |
| **E1-8. Errors** | Errors have a code, plain message and request ID, and reveal no internals |
| **E1-9. Logger module** | A self-contained `logger` package writes structured JSON and redacts sensitive values, following architecture section 9. Tests prove that passwords, cookies, tokens and nested sensitive fields never appear |
| **E1-10. API request logs** | Every request logs its request ID, method, route pattern, status and duration, plus user and organisation IDs when known. Tests prove that bodies, headers, query strings and link tokens never appear, including when a request fails |

## Web

| Story | Accepted when |
|---|---|
| **E1-11. Design tokens** | Colour, type, spacing and focus tokens meet WCAG 2.2 AA. Light theme only for now |
| **E1-12. Component gallery** | Every `ui` component and state can be viewed locally |
| **E1-13. Form components** | Button, link, text, password and select fields work by keyboard and show errors clearly |
| **E1-14. Overlays and display** | Dialog, menu, table and alert do the same. One PR per component if needed |
| **E1-15. Web shell** | Routing, layout, content security policy, and standard loading, error and not-found pages |
| **E1-16. System status slice** | A page shows whether the API and database are available, through every layer, revealing nothing else |

**Complete when:** the status page works end to end, and tenant isolation tests pass on real Postgres.
