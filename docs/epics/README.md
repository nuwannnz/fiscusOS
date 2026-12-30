# fiscusOS: Initial Epics

Status: approved, 2026-12-29. Stories are GitHub issues, grouped by [milestone](https://github.com/nuwannnz/fiscusOS/milestones); these files hold each epic's goal and shared rules. Sources: [PRD](../PRD.md), [architecture](../architecture.md) and the product owner's outline.

| Epic | Outcome |
|---|---|
| [0. Project foundation](epic-0-project-foundation.md) | Clone, run, test and version the project |
| [1. Application foundation](epic-1-application-foundation.md) | Database, API and UI patterns proven end to end |
| [2. Platform authentication](epic-2-platform-authentication.md) | Platform users sign in and manage each other |
| [3. Organisations and users](epic-3-organisations-and-users.md) | Create an organisation, add users, reach an empty dashboard |

Epics run in order, and so do stories unless they are independent.

## Rules

- **One story is one PR of around 200 changed lines at most**, including tests. Lockfiles and generated files do not count.
- If a story will clearly exceed that, split it before starting. Never drop tests to fit.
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
- Shared concrete types in `core`, including `Money`. Epics 2 and 3 still define the types they need in their own modules
- Audit log, hash chain and verification
- The outbox. Until then, email is sent after the change is saved, and failures can be resent

Epics 2 and 3 therefore ship without an audit trail. When the audit log is added, it must also cover their sign-ins, user and permission changes (AI-2, PA-5), before any real customer data. How it treats personal data (PRD question 7) is decided then.

## Decisions made

| # | Decision |
|---|---|
| 1 | The repository and CI use GitHub and GitHub Actions |
| 2 | The system emails invitations |
| 3 | Every organisation has a login page with its key in the URL. The general login asks for that key, without search. Users who forget it can have their organisations emailed to them |
| 4 | Epic 3 includes the first entity, with name, base currency and fiscal year start only |
| 5 | Role permissions for Epic 3 are as listed there |
| 6 | Solo has only owner and accountant. The invitee is always an accountant |
| 7 | Anyone can create an organisation in any edition for now. Later, platform admins will create Enterprise organisations |
