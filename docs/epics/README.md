# fiscusOS: Initial Epics

Status: approved, 2026-12-29. Epics 1 to 3 were regrouped into Epics 1 to 15 on 2026-12-30, with the same stories. Epic 2 was split into Epics 2, 16, 17 and 18 on 2026-12-31, so that each story fits in 250 lines. Stories are GitHub issues, grouped by [milestone](https://github.com/nuwannnz/fiscusOS/milestones); these files hold each epic's goal and shared rules. Sources: [PRD](../PRD.md), [architecture](../architecture.md) and the product owner's outline.

| Epic | Outcome |
|---|---|
| [0. Project foundation](epic-0-project-foundation.md) | Clone, run, test and version the project |
| [1. Database and tenant isolation](epic-1-database-and-tenant-isolation.md) | Tenant data is separated in the database, and CI keeps it that way |
| [2. Described routes](epic-2-described-routes.md) | Every request and response is checked against its description |
| [16. Safe errors and access](epic-16-safe-errors-and-access.md) | Failures reveal nothing, and routes are refused unless public |
| [17. Safe logging](epic-17-safe-logging.md) | Any code can log, and sensitive values are removed |
| [18. API request logs](epic-18-api-request-logs.md) | Every request can be traced |
| [3. Design system](epic-3-design-system.md) | Screens can be built from shared, accessible components |
| [4. Web foundation](epic-4-web-foundation.md) | One thin slice works from UI to database |
| [5. Platform identity](epic-5-platform-identity.md) | A new deployment's first admin can sign in through the API |
| [6. Platform sign-in](epic-6-platform-sign-in.md) | A platform user signs in and out in the browser |
| [7. Session safety](epic-7-session-safety.md) | Sessions expire and rotate without losing work |
| [8. Platform user management](epic-8-platform-user-management.md) | Platform admins invite and manage other platform users |
| [9. Platform account care](epic-9-platform-account-care.md) | Platform users manage their own password and sessions |
| [10. Organisation and roles](epic-10-organisation-and-roles.md) | The API creates an organisation with its entity and owner |
| [11. Organisation sign-in](epic-11-organisation-sign-in.md) | Organisation users sign in and see only what their role allows |
| [12. Sign-up and dashboard](epic-12-sign-up-and-dashboard.md) | A new user signs up and reaches an empty dashboard |
| [13. Finding your way back](epic-13-finding-your-way-back.md) | Users find their organisation and recover access |
| [14. Invitations](epic-14-invitations.md) | Owners and admins add users to their organisation |
| [15. Changing access](epic-15-changing-access.md) | Roles can be changed and access revoked |

Epics run in the order of the table, and so do stories unless they are independent. Epics 16 to 18 come before Epic 3. They have higher numbers so that the later epics keep theirs.

## Rules

- **One story is one PR of at most 250 changed lines**, added plus deleted, including tests. Lockfiles and generated files do not count.
- **One epic is at most 8 stories**, counting closed ones. Larger epics are split into several, each with its own outcome. Epic 0 was planned before this limit.
- Every story is planned before it is written, with the lines of each file, and split if the total is over 250. The plan is part of the story and the factory reuses it. Never drop tests to fit. See [creating a story](../software-factory.md#creating-a-story).
- Each story's issue needs a full spec and the `approved` label before it is built. See [the software factory](../software-factory.md).
- Each PR targets `develop` and leaves it working. Unfinished features are not reachable by users.

## Done means

- Tests written first, and all checks pass.
- UI flows have Playwright and accessibility coverage, and work by keyboard and on a phone.
- New tenant data paths have cross-tenant tests.
- Changes that span several records complete fully or not at all.

Stories do not repeat these.

## Deferred to the accounting epics

- Shared unit of work and idempotency keys
- Shared concrete types in `core`, including `Money`. Epics 5 to 15 still define the types they need in their own modules
- Audit log, hash chain and verification
- The outbox. Until then, email is sent after the change is saved, and failures can be resent

Epics 5 to 15 therefore ship without an audit trail. When the audit log is added, it must also cover their sign-ins, user and permission changes (AI-2, PA-5), before any real customer data. How it treats personal data (PRD question 7) is decided then.

## Decisions made

| # | Decision |
|---|---|
| 1 | The repository and CI use GitHub and GitHub Actions |
| 2 | The system emails invitations |
| 3 | Every organisation has a login page with its key in the URL. The general login asks for that key, without search. Users who forget it can have their organisations emailed to them |
| 4 | Epic 10 includes the first entity, with name, base currency and fiscal year start only |
| 5 | Role permissions for Epics 10 to 15 are as listed in [Epic 10](epic-10-organisation-and-roles.md#permissions) |
| 6 | Solo has only owner and accountant. The invitee is always an accountant |
| 7 | Anyone can create an organisation in any edition for now. Later, platform admins will create Enterprise organisations |
