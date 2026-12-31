# fiscusOS: Initial Epics

Status: approved, 2026-12-29. Epics 1 to 3 were regrouped into Epics 1 to 15 on 2026-12-30, with the same stories. Stories are GitHub issues, grouped by [milestone](https://github.com/nuwannnz/fiscusOS/milestones); these files hold each epic's goal and shared rules. Sources: [PRD](../PRD.md), [architecture](../architecture.md) and the product owner's outline.

| Epic | Outcome |
|---|---|
| [0. Project foundation](epic-0-project-foundation.md) | Clone, run, test and version the project |
| [1. Database and tenant isolation](epic-1-database-and-tenant-isolation.md) | Tenant data is separated in the database, and CI keeps it that way |
| [2. API foundation](epic-2-api-foundation.md) | Routes are typed, refused by default and logged safely |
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

Epics run in order, and so do stories unless they are independent.

## Rules

- **One story is one PR of at most 1000 changed lines**, added plus deleted, including tests. Lockfiles and generated files do not count.
- **One epic is at most 5 stories**, counting closed ones. Larger epics are split into several, each with its own outcome. Epic 0 was planned before this limit, and the product owner allowed 6 stories in Epic 2.
- Every story is planned when it is created, with an estimate for each file, and split if the total is over 1000 lines. A higher limit needs the product owner's approval in the spec. Never drop tests to fit. See [creating a story](../software-factory.md#creating-a-story).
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
