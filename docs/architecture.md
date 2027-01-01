# fiscusOS: Architecture

| | |
|---|---|
| Status | Draft for review |
| Date | 2026-12-29 |
| Scope | First release |
| Requirements | [PRD.md](PRD.md); requirement IDs below refer to it |

Section 1 records the product owner's decisions. The later sections are the detailed design that follows from them. Anything undecided is in [section 12](#12-open-decisions).

**Data integrity is the highest priority.** Where it conflicts with convenience, speed or design purity, integrity wins.

## 1. Decisions

| Area | Decision | Reason |
|---|---|---|
| Language | TypeScript for backend and frontend | One language, shared types |
| Shape | Modular monolith: one API, one database | Allows one transaction across modules |
| Core | Pure TypeScript accounting engine, no runtime dependencies | Testable and reusable; test tools are allowed |
| Monorepo | Nx with pnpm | Lint rules enforce module boundaries |
| Design | Domain-driven design in every module | Consistency, maintainability, extendability |
| Transactions | One transaction may span modules | A financial operation completes in full or has no effect (AI-6) |
| Values | Concrete types, never raw numbers or strings, in domain and application code | Invalid or mixed-up values cannot exist |
| Database | PostgreSQL, not swappable | Its constraints, triggers and row-level security (RLS) enforce the guarantees |
| Data access | Drizzle | Close to SQL; suits an append-only ledger |
| Backend framework | NestJS, at the edge only, which includes `contracts/nest` | Global guards allow deny-by-default permissions (AC-6) |
| Frontend | React, with React Router | Its loaders cover loading, errors and unknown addresses without another library |
| UI | React Aria Components, Tailwind and our own design tokens | Accessibility and keyboard entry (UX-7, UX-8) |
| Local development | Fully local, in Docker | |
| Testing | TDD, strict unit tests, Playwright for UI flows | |
| Hosting | AWS, at most $5 per month during development | No data residency constraint |
| Scale | 10 organisations for now | Prefer the simplest correct design |
| Consolidation | Rules deferred | The ledger supports many entities now |

### Versions

Checked on 2026-12-29. Pin exact versions in the lockfile and Docker images.

| Tool | Version |
|---|---|
| Node | 26 LTS |
| TypeScript | 6.0.3 |
| pnpm | 12.31.0 |
| Nx | 24.2.1 |
| Prettier | 3.10.3 |
| NestJS | 12.7.6 |
| `@nestjs/swagger`, which NestJS needs to generate OpenAPI | 12.2.0 |
| Zod | 4.6.7 |
| Pino, hidden inside `logger` | 10.4.0 |
| PostgreSQL | 19 |
| Drizzle ORM / Drizzle Kit | 0.45.4 / 0.31.11 |
| `pg` driver | 8.23.1 |
| React | 19.3.1 |
| React Aria Components | 1.23.0 |
| Tailwind | 4.3.5 |
| Testing Library (React) / jsdom / axe-core | 16.3.3 / 31.3.0 / 4.14.1 |
| Vite / Vitest | 8.4.6 / 5.1.2 |
| Playwright | 1.66.1 |
| React Router | 8.5.5 |
| fast-check | 5.0.1 |
| Testcontainers | 12.2.4 |
| ESLint / typescript-eslint | 10.17.0 / 8.79.0 |
| commitlint | 21.3.0 |
| Nodemailer, hidden inside `identity` | 11.4.1 |
| Mailpit, for local development and tests only | 1.35.1 |

- **TypeScript stays on 6** until Nx and typescript-eslint support 7. Both are needed to enforce module boundaries.
- **Drizzle stays on the stable 0.45 line** while 1.0 is a release candidate. Move to 1.0 once it is stable, before any real customer data.
- **PostgreSQL 19** was not confirmed as generally available on Amazon RDS. Check before choosing production hosting.
- **NestJS validates Zod schemas and generates OpenAPI from them natively**, so `nestjs-zod` is not needed.

## 2. Repository layout

```text
apps/
  api/          NestJS: composition, guards, HTTP
  web/          React application
  e2e/          Playwright tests
packages/
  core/         Accounting engine, no runtime dependencies
  modules/      One package per business module
  contracts/    API request and response schemas; `contracts/nest` attaches them to NestJS routes
  db/           Drizzle schema, SQL migrations, unit of work
  ui/           Design system
  logger/       Structured logging and redaction
```

### Modules

| Module | Responsibility |
|---|---|
| `identity` | Logins, sessions, roles, permissions, platform users, support access |
| `organisations` | Organisations, entities, editions, client businesses |
| `contacts` | Customers and vendors |
| `ledger` | Chart of accounts, journals, periods, reversals, exchange rates |
| `tax` | Tax codes, rates, effective dates |
| `receivables` | Invoices, credit notes, customer payments |
| `payables` | Expenses, bills, vendor credits, vendor payments |
| `banking` | Statement import, matching, reconciliation |
| `approvals` | Approval rules and decisions |
| `reports` | Financial statements, ageing, tax summary |
| `data-transfer` | CSV import and full export |
| `audit` | Tamper-evident audit log |
| `system` | Whether the system is working, for everyone |

## 3. Domain-driven design

Every module has the same four layers:

| Layer | Contains | May import |
|---|---|---|
| `domain` | Aggregates, value objects, domain rules | `core` |
| `application` | Use cases, ports, the module's public interface | Own `domain`, `core`, other modules' public interfaces |
| `infrastructure` | Drizzle repositories and adapters | Own `domain` and `application`, `core`, `db`, `logger` |
| `http` | NestJS controllers | Own `application`, `contracts`, `logger` |

Rules, enforced by Nx tags and lint in CI:

- `core` and `logger` import no other workspace package. `domain` never imports NestJS, Drizzle or Zod.
- A module uses another only through its public interface, never its tables or internals.
- Module dependencies are one-way. For example, `receivables` calls `ledger`; `ledger` never calls `receivables`.
- `web` may import `core`, for example to preview totals. The server's result is always authoritative.
- Each project has a `type:<kind>` tag in its `package.json`, and each module also has `module:<name>`. `web` may import only `core`, `contracts` and `ui`, and uses only the main entry point of `contracts`, never `contracts/nest`.
- Imports are denied by default: `contracts`, `db`, `ui` and `e2e` import no workspace package until the story that creates each one allows it. So far `api` may import only `db`, `contracts`, `logger` and modules.
- `api` puts each module together, so it alone may also import `@fiscus-os/<module>/http` and `@fiscus-os/<module>/infrastructure`. Everything else uses only the module's entry point.
- Module files sit in one of the four layers, apart from the entry point `src/index.ts`. A file anywhere else may import no workspace package or module file.

Practical limits that keep DDD from getting in the way:

- **A journal entry is an aggregate; an account or ledger is not.** Loading an account's full history to post one entry would be slow and prone to conflicts.
- **Simple modules have small domains.** Contacts keeps the same layers but does not need invented complexity.
- **Reports are the read side.** Report rules and statement structure are domain code. Data comes from SQL queries behind a port, without loading aggregates. These read-only queries are the one exception to the rule against reading another module's tables.
- **Add an interface only at a real boundary**, such as persistence, clock, email or file storage.

### Concrete types, not raw values

Domain and application code never passes raw numbers or strings. Every such value has a concrete type that validates it on creation, so an invalid value cannot exist.

| Kind | Examples |
|---|---|
| Identifiers | `OrganisationId`, `EntityId`, `AccountId`, `JournalEntryId` |
| Amounts and rates | `Money`, `ExchangeRate`, `TaxRate`, `Quantity`, `UnitPrice` |
| Dates and periods | `AccountingDate` (no time or time zone), `FiscalPeriod` |
| Codes and references | `AccountCode`, `CurrencyCode`, `InvoiceNumber`, `IdempotencyKey` |
| Text | `EmailAddress`, `ContactName`, `Description` |
| Counts and versions | `LineCount`, `RecordVersion` |

- Types are immutable and compared by value.
- Types are nominal: passing an `EntityId` where an `AccountId` is expected must not compile. TypeScript compares types by shape, so each needs a private field or brand.
- Fixed sets of values, such as invoice status, use closed union types, not open strings.
- Raw values appear only inside these types and at the edges: HTTP, database, files and configuration. The edge converts them immediately.
- Types shared across modules live in `core`; the rest live in their module's `domain`.
- Lint rules flag raw `number`, `string` and `bigint` in public domain and application signatures; `boolean` is allowed. A module's value objects live in `domain/value-objects/`, the only folder exempt from this rule. Review covers what lint cannot.

### What belongs in the core

Shared value objects such as `Money`, `Currency`, `Decimal` and `ExchangeRate`, rounding, journal entry construction and balance rules, reversals, tax calculation, exchange gains and losses, and period rules. It has no I/O and never reads the clock; callers pass in dates, rates and settings.

## 4. Transactions

A use case runs inside one explicit unit of work, which sets the tenant context and passes the transaction to every module involved.

Issuing an invoice commits all of these together, or none:

1. Reserve the idempotency key.
2. Mark the invoice as issued.
3. Post the journal entry through `ledger`.
4. Write outbox messages for side effects such as email.
5. Append the audit record.

- **No external calls inside a transaction.** Side effects run from the outbox after commit. Delivery may repeat, so handlers must tolerate duplicates.
- **Idempotency (AI-7).** Every request that creates or posts financial data carries an idempotency key, unique within the organisation. A repeat returns the original result; the same key with different content is rejected.
- **Concurrent edits.** Editable records carry a version number, and stale updates are rejected.

## 5. Ledger integrity

The core rejects invalid entries first, with useful errors. Postgres independently enforces the same guarantees (AI-1).

| Guarantee | Database enforcement |
|---|---|
| Entries balance | Deferred constraint trigger checks at commit that base-currency debits equal credits |
| Entries are complete | The entry header stores its line count and total. The same trigger checks them, so lines cannot be added later, even in balanced pairs |
| Posted entries never change | The application role has only `SELECT` and `INSERT`. Triggers also reject `UPDATE` and `DELETE` from any role |
| Closed periods stay closed | A trigger locks the period row with `FOR SHARE` and rejects the entry unless the period is open. Closing updates that row, so posting and closing cannot overlap |
| Lines use the right books | Composite foreign keys include `org_id` and `entity_id` |
| An entry is reversed at most once | Unique constraint on the reversed entry's ID |

- **Drafts live in separate tables** and never enter the ledger (LG-5).
- **"Reversed" is derived** from the existence of a reversing entry, never stored as a flag on the original.
- **Balances are calculated from journal lines.** There are no stored balances at this scale. If measurement later justifies them, they must be rebuildable and checked against the ledger (AI-8).

## 6. Money

`Money` is an immutable value object in `core`, and the only way domain and application code handles amounts. It holds a `bigint` in minor units and a `Currency`, which defines the number of decimal places.

`Money` encapsulates:

- **Creation:** from minor units (`bigint`) or a decimal string. It never accepts a JavaScript `number`, and rejects a string with more decimal places than the currency allows instead of rounding it silently.
- **Arithmetic:** add, subtract, negate, compare and allocate. Combining different currencies is an error. Allocation never loses or creates a minor unit.
- **Multiplication and conversion:** by an exact `Decimal` or `ExchangeRate`, always with an explicit rounding rule.
- **Formatting:** an exact decimal string for the API and exports, and a localised string for display. The caller passes the locale.

Exchange rates, tax rates, quantities and unit prices need more precision than minor units, so they use their own types (`ExchangeRate`, `TaxRate`, `Quantity`, `UnitPrice`), built on an exact `Decimal` in `core`.

| Boundary | Representation |
|---|---|
| Domain and application | `Money`, never a raw `bigint` or string |
| Postgres | `bigint` minor units with a currency code; `numeric` for rates, quantities and unit prices. Repositories and report queries convert to and from the value objects |
| API JSON | Decimal string with a currency code, such as `{ "amount": "10.50", "currency": "USD" }`. Never a JSON number |
| Web app | Parses to `Money`, and uses it for previews and display |

Accounting rules that use it:

- Lines store the transaction amount, currency, rate used and base amount (FX-1, FX-2).
- Entries must balance in base currency. Rounding differences post to an explicit account, never disappear.
- Rounding happens only at named points, each with a stated rule and tests (AI-5).

## 7. Tenant isolation

The organisation is the tenant. Every tenant table has `org_id`.

| Database role | Use | Access |
|---|---|---|
| Migration | Schema changes only | Owns the tables |
| Application | Organisation requests | Subject to RLS; not an owner, no `BYPASSRLS` |
| Platform | Platform administration | No access to financial tables (PA-4) |

- Every tenant table uses `ENABLE` and `FORCE ROW LEVEL SECURITY`, with policies for reads and writes.
- Tenant context is set per transaction, so it cannot leak through pooled connections. With no context, queries return no rows.
- Foreign keys include `org_id`, because Postgres foreign key checks bypass RLS.
- Entity access within an organisation (AI-9) is checked by the application on every request, backed by composite keys.
- Sign-in first resolves the organisation from its URL or organisation field (AC-8), then runs in that organisation's context.
- The "Forgot your organisation?" lookup is the only organisation-user query that crosses tenants. It returns only the organisations linked to an email address, and the result is only ever emailed to that address.
- Platform users, their sessions and their sign-in attempts are in `platform_users`, `platform_sessions` and `platform_sign_in_attempts`, which belong to no organisation. Only the platform role can use them. The API connects with both runtime roles, in separate pools.
- Support access uses the application role in a read-only transaction, after checking for a current grant.
- A CI check inspects the migrated database. Every table in every schema except Postgres's own is a tenant table unless it is listed, with a reason, in `packages/db/src/test/constants/non-tenant-tables.ts`. It fails if a tenant table lacks a non-null `uuid` `org_id`, lacks enabled and forced RLS, has any policy other than the one below, has a foreign key to another tenant table that does not match `org_id` to `org_id`, or lets a runtime role truncate it, refer to it or add triggers to it. It also fails for a materialized view that is not listed.

### The pattern for a tenant table

- `org_id` has type `uuid`.
- The migration that creates the table calls `protect_tenant_table()` once. It enables and forces RLS, and adds one policy for the application role, covering reads and writes. It grants no table privileges, so the same migration grants what the table needs.
- The policy compares `org_id` with `current_org_id()`, which is empty when no organisation is set.
- A key that another tenant table refers to includes `org_id`, as does the foreign key.
- `TRUNCATE` is never granted, because it ignores RLS.
- A view is created `WITH (security_invoker = true)`, so that it reads with the caller's permissions.
- Each partition needs its own `protect_tenant_table()` call, because the parent's protection does not cover a partition that is queried directly.
- Application code reaches tenant tables through `runForOrganisation` in `db`, which runs work in one transaction for one organisation.

## 8. Audit log

- Records are written in the same transaction as the change, with who, when, what, and previous and new values (AI-2).
- The table is append-only, with the same protections as the ledger.
- Each organisation has its own hash chain: every record includes the previous record's hash. Platform actions have a separate chain.
- Appending locks the chain head, so it is the last step in a transaction.
- A database administrator could rewrite an entire chain. The latest hash is therefore regularly copied outside the database, and a verification command checks the chains against those copies.

## 9. API and frontend

- The web app uses only the public, versioned API (AI-4). There are no private endpoints.
- Schemas in `contracts` validate requests, generate the OpenAPI document and type the web client.
- Each `/v1` route is described once, with `defineRoute` in `contracts`.
- A controller method takes its method, path and success status from its description, with `Route` in `contracts/nest`. Controllers use `@Controller()` without a path, which would be put in front of the described one.
- A query or body in a description refuses unlisted fields, and no part uses Zod's coercion, or `defineRoute` fails. A transform written by hand can still misread empty text, so review covers it.
- A response in a description drops unlisted fields and never changes a value, or `defineRoute` fails. A custom check can change a value unnoticed, so review covers it.
- `Route` checks the parameters and query together before the method runs, and refuses a request that does not match with 400. A route that describes no query refuses every query field. The method receives only the checked values, and a method that expects other types does not compile.
- `Route` checks the body together with the parameters and query. It refuses a body that is not described, or in a format the API cannot read, with 400. An empty body counts as no body. The API must be created with NestJS's `rawBody` option, which shows that a body sent in chunks is empty.
- `Route` checks every response against its description before sending it. Unlisted fields are removed, and a response that does not match fails with 500. A method whose result does not match does not compile.
- A route is public or names the permission it needs. It says so with `access` in its description, or with `Access` from `contracts/nest` on a method without one.
- Every route is refused unless it is public, before its input is checked. A route that needs a permission returns `not_signed_in` until the user signs in, and `forbidden` if their role lacks it. One that declares nothing returns `forbidden`. Edition limits are checked in the same place (ED-2).
- A route is never registered directly with Express, where access is not checked, and CI fails if one is. NestJS middleware limited to one controller or HTTP method looks the same, so it fails too. Middleware that answers a request by itself, and a controller's method given to Express directly, cannot be detected, so review covers them.
- CI fails if a route of the API declares no access, or is public without being in `apps/api/src/test/constants/public-routes.ts`, with a reason. The product owner reviews additions.
- The session, its user and their role are read from the database on each request, so revocation is immediate (AC-5). Each platform role's permissions are listed in the `identity` module. Every platform user has `own-platform-account.manage`, to see who they are and manage their own session.
- Errors have stable codes and say how to fix the problem (UX-5).
- The error codes, each with its status and message, and the error format are in `contracts`. The format for clients accepts any code, so an older client can read a newer one.
- A controller fails with `ApiError` from `contracts/nest`, which the API returns in the error format. A request that does not match its description fails with `invalid_request` and lists every invalid field, without repeating submitted values. Messages written by hand in a description must not repeat them either, so review covers it.
- The API document is public, at `GET /v1/openapi.json`, and lists every described route. A schema that refers to itself must have a name, given with `.meta({ id })`, or two of them could overwrite each other in the document.
- Every other failure has the same format. An unexpected one returns `internal_error`, which reveals nothing about its cause, and a response that fails after it has started is cut off. NestJS answers a file that fails by itself, so the first route that sends a file must handle that.
- The API makes a random ID for every request and returns it in the `X-Request-Id` header. An ID sent by the caller is ignored.
- The web app calls a described route with `callApi` in `apps/web/src/api`, typed from its description. It returns only a checked response, and fails with `ApiFailure`, which has the code, message, request ID and invalid fields. The codes `unreachable` and `unexpected_response` exist only there.
- A described method receives only its inputs. A controller that sets a cookie takes NestJS's `REQUEST`, and sets it on that request's response.
- The page and the API share one address. In development, Vite passes `/v1` on to the API.
- `GET /v1/status` is public and says only whether the database answers. Callers share one check, so requests cannot use up the database connections.
- A page loads its data in a React Router loader. The layout stays when a page loads or fails, and a slow load is announced without removing the current page. The error page shows only the message and request ID of an `ApiFailure`.
- Platform pages are under `/platform`. One route loads the signed-in platform user for all of them, and leads to `/platform/sign-in` when there is none.
- The content security policy is in `apps/web/src/build`. It allows only the app's own files, with no inline code. The built page holds it, but browsers accept `frame-ancestors` only in a header, so **whatever serves the web app must also send the policy as a header**, and return the page for unknown addresses. Zod runs without `eval`, which the policy blocks.
- The design system in `ui` defines tokens for colour, type and spacing, and wraps React Aria Components. Application code uses `ui`, not the underlying library. See [design-system.md](design-system.md).
- The design has a light and a dark theme that share the same token names. Tables have clear lines between cells, cards have soft edges, and table rows are compact (32px) by default.

### Sessions and request security

The API cannot tell the web app from any other HTTP client, so security never depends on where a request comes from. Anyone holding a live session can act as that user; the design protects the session and limits the damage if it is stolen.

- **Server-side sessions.** The browser holds a session ID and an unguessable secret in an `HttpOnly`, `Secure`, `SameSite` cookie, limited to the exact host. The database stores only a hash of the secret. Page scripts and browser storage never hold it. Platform users have their own cookie, `__Host-fiscus_platform_session`, which is `SameSite=Strict`.
- **Expiry.** Sessions end after 2 hours idle, or 12 hours in total, by the database's clock. Expired ones are deleted when used, or when someone next signs in. Sign-in issues a new session ID, and a password change ends the user's other sessions. Choosing a new password by link or command ends all of them. A sign-in that is under way with the old password then fails.
- **Password re-entry** is required for sensitive actions: inviting platform users, changing roles, deactivating users, reopening a period, exporting all data and creating API credentials. The request itself carries `currentPassword`, which is checked like a sign-in and counts towards the same limits on attempts, so a stolen session cannot guess it or skip the check. In the web app, `ConfirmPasswordDialog` asks for it. The product owner decided on 2027-01-01 that every invitation needs it, whatever the role.
- **Browser protections.** Every request that can change something is checked for CSRF before its access, including sign-in, and one sent by another site fails with `cross_site_request`. The check uses `Sec-Fetch-Site`, or else compares `Origin` with the address called, so a proxy must keep the `Host` header. A request with neither header is not from a browser, and is let through. The web app has a strict content security policy. CORS is not treated as access control.
- **Leak prevention.** Traffic is HTTPS only, except on a local machine. Sensitive values are never logged; see [Logging](#logging).
- **Visibility.** Users can see and end their active sessions. Each shows when it started and was last used, and which one is the current one. No device or location is stored. Sign-ins and ended sessions are recorded in the audit log.
- **Replay.** Idempotency keys stop an exact replay from posting twice. They do not stop a stolen session from sending new requests.

#### Detecting copied sessions

The session secret rotates every 10 minutes, so a copied cookie eventually conflicts with the original.

1. When rotation is due, the server sends a new secret. The current one stays valid until the new one is first used, and the server repeats the same new secret until then. A lost response therefore cannot sign the user out.
2. Once the new secret is used, the old one works only for a 60-second grace period, which covers parallel requests and multiple tabs.
3. If an old secret appears after the grace period, the server ends that session, records it in the audit log and asks the user to sign in again.

- The database holds only hashes, so a new secret is derived from the current one and a random salt stored with the session. The server can therefore repeat it, but the database alone does not reveal it.
- Each session keeps the hashes of all its old secrets, at most one for every 10 minutes of its 12 hours.
- Until the audit log exists, ending a copied session only writes the log entry `Session ended because an old secret was used`, with the user's ID.
- Only that session ends. The account is never blocked, so this cannot be used to lock a user out.
- Only a secret previously issued for that session triggers this. An unknown secret is simply rejected.
- Rotation is atomic, so parallel requests cannot create competing secrets. Each request locks its session while its secret is checked.
- The browser must accept the new cookie. A client that ignores it keeps its secret until the session ends.
- Detection is not immediate. A thief can act until an old secret is reused or the session expires, which is why expiry limits and password re-entry are still needed.

A per-request sequence number was considered and rejected: it is guessable, and multiple tabs, parallel requests and lost responses would block genuine users.

Binding sessions to a device is not in the first release.

#### When a session expires

- The web app keeps the open form in memory and asks the user to sign in again over it, so no work is lost (UX-5).
- It then resubmits with the same idempotency key, so a request that had already succeeded is not repeated.
- If a different user signs in, the form is discarded. This includes signing in from another tab.
- An action on a platform page sends every change with `callForPageUser` in `apps/web/src/pages/platform`, which does this. It checks who is signed in just before sending, so a sign-in from another tab in that instant is not noticed.
- Until idempotency keys exist, only a request refused with `not_signed_in` is sent again, because the API refuses it before doing anything. After a lost response the form stays, and the user decides whether to send it again.

### Passwords

- At least 15 characters, because the first release has no MFA. There are no forced character mixes or regular expiry.
- New passwords are not checked against lists of known breached passwords. The product owner decided this on 2027-01-01.
- Passwords are hashed with Argon2id, which Node provides, using 19 MiB of memory, 2 passes and 1 lane. Each hash keeps the cost it was made with, so the cost can be raised later.
- Sign-in answers every refusal with `sign_in_failed`, whether the address is unknown, the password is wrong or the user is deactivated. It checks a password of the same cost each time, so the time taken does not tell either.
- Changing a password needs the current one, checked like any password re-entry. It replaces only the password that was checked, so a reset in the same moment wins.
- A user who forgot their password asks for a link by email. The answer is the same for every address, and comes before the user is looked up, so the time taken does not tell either. Only an active user gets a link. Whoever asks is not told if the email could not be sent, which is only logged.
- Requests for a link are limited like sign-in attempts, with the same numbers but counted apart, so neither keeps a user from the other.
- `pnpm platform:reset-admin-password` sets the password of an active platform admin when email is unavailable. It needs access to the deployment's database, and refuses anyone else's address.
- Replacing a password in any way cancels the user's reset link.
- Repeated sign-in attempts are slowed down, without locking the account. An account has 5 free attempts and a network address 20. Each further attempt has to wait, for 1 second at first, doubling up to 1 minute. One that comes too soon fails with `too_many_attempts`, whether or not the account exists, and is not counted.
- An attempt is counted before its password is checked, so parallel attempts cannot pass together. Signing in clears the account's attempts, and an hour without attempts clears them all. They are in `platform_sign_in_attempts`, with email and network addresses only as hashes.
- An address that an account signed in from is remembered for 30 days, and the account's attempts there are counted apart. Attempts from elsewhere therefore cannot keep a user out. From a new address, a user may have to compete with an attacker for the next attempt while an attack lasts.
- An IPv6 address counts as its /64 network, because one person can use all of it.
- The network address is that of the connection. Behind a proxy, `TRUSTED_PROXIES` must list the proxy's IP addresses or ranges. Only they can name another address, in `X-Forwarded-For`. Without the setting, everyone behind the proxy shares one address.

### Platform users

- Platform admins have `platform-users.manage`, to list, invite, change and deactivate platform users. Platform staff do not.
- A user is `invited` until they choose a password, then `active`, and at the end `deactivated`. There is no way back from `deactivated`, and the email address stays in use.
- Changing a role applies to the user's next request. Deactivating also deletes their sessions and links.
- At least one platform admin stays active. Changes to platform users run one at a time, so two admins cannot remove each other at the same moment. An invited admin does not count until they choose a password.

### One-time links

- A link works once and holds a random 256-bit secret, of which `platform_one_time_links` keeps only the hash. A user has at most one link for each purpose, so a newer one cancels the older.
- Invitation and email verification links expire after 72 hours and password reset links after 1 hour, by the database's clock. Invitations and password resets are sent so far.
- The secret is after the `#` of the address, which browsers never send. Servers, proxies and their logs therefore do not see it. The page sends it in the body of a request.
- A link that is unknown, used, cancelled or expired is refused with `link_not_valid`, which does not say which.

### Email

- Email is sent over SMTP, so any provider works. `SMTP_URL`, `EMAIL_FROM` and `WEB_URL` are required. The connection must be encrypted, unless `SMTP_TLS` is `off`, which is only for a mail server on the same machine or private network.
- Links start with `WEB_URL`, never with the address of the request, which a caller could choose.
- A password reset is sent after the request is answered. Stopping the API at that moment can lose it, and the user then asks again.
- An invitation is sent after its user and link are saved, while the admin waits, so they are told at once if it was not sent, and can send a new one. It does not use the outbox, because that could only report a failure later.
- A failure is logged as `Email was not sent`, with a code but without the address or the server's words. A mail server can accept an email and still not deliver it, which the API cannot tell.

### API credentials

- Each credential belongs to one organisation and has its own limited permissions, which never exceed its creator's current permissions. This is checked on every request.
- Each has an expiry date and can be revoked immediately.
- It stops working when its creator's access is revoked (AC-5). Before revoking a user, admins see a warning listing the credentials affected.
- The secret is shown once, and only its hash is stored.
- Credentials cannot create credentials or change roles. Those operations are in the public API but require a signed-in user session.
- The audit log records which credential made each change.

### Logging

`logger` is a self-contained package with its own small interface. The logging library is hidden inside it, so it can be replaced without changing callers. `core` and `domain` code never logs.

- Logs are structured JSON written to standard output, so any host can collect them. The API writes nothing else there: NestJS's own messages are off. If the API cannot start, it says why in plain text on standard error.
- Messages are fixed text, with values in fields. A sensitive value inside a message cannot be found reliably.
- **Log only what is chosen.** Each request leaves one entry with a fixed list of safe fields: request ID, method, route, status, duration in milliseconds, and the user and organisation IDs once known. A status of 500 or above is logged as an error. Bodies, headers and query strings are never logged.
- **Log route patterns, not URLs.** `/v1/platform/users/:id` is logged, never the real path. Never put a secret in a path, even so, because a proxy may log it. The route is left out if the request failed before one was found.
- **Every failure leaves its cause.** A failure answered as `internal_error` also leaves one error entry, with the cleaned error. If the response was not completed, such as when the caller disconnects, the request entry has no status and is logged as information.
- **Redaction is a second safeguard.** The logger removes sensitive fields at any depth, including passwords, cookies, tokens, email addresses, phone numbers, addresses, names and financial amounts. The name of a field decides, so a sensitive value in a field with a safe name, such as `note`, is not found. Our own code does this, not the logging library.
- **Secret types protect themselves.** Types such as `Password` print as `[REDACTED]` however they are converted to text or JSON. The logger respects their `toJSON`.
- **Errors are cleaned.** Messages can include row values, SQL and query parameters, so only the type, a Postgres or system code, the table and constraint of a Postgres error, the stack without its message, and the cause in the same form are logged.
- **Logging never fails.** It never throws or ends the process. A value that cannot be read is written as `[UNREADABLE]`, and entries are lost if standard output keeps failing.
- People and organisations appear by ID only. Every entry for a request carries its request ID, and the user and organisation IDs once they are known. The log context holds only these three, and a field cannot replace them.
- Logs help with diagnosis and may be deleted. They never replace the audit log.

## 10. Testing

TDD is the default: write a failing test first.

| Level | Covers |
|---|---|
| Unit | Core and every module's domain and application code |
| Property-based | Core: entries always balance, reversals net to zero, allocation loses nothing |
| Integration, on real Postgres | Triggers, RLS, grants, repositories, idempotency, concurrency |
| API | Permissions, editions, contracts and cross-tenant attempts on every data path (AI-3) |
| End to end, Playwright | Every UI flow: happy path and critical failures, with accessibility checks |

- Integration tests use the application database role. Testing as the owner would hide permission faults.
- Postgres is never mocked where a test claims to prove an integrity guarantee.
- Role and edition combinations are tested at API level, not in Playwright.
- Concurrency tests include posting while a period closes, duplicate requests, double reversal, and session rotation with parallel requests and lost responses.
- CI blocks merging on lint, type checks, boundary rules or any test failure.

## 11. Environments

### Local

Docker Compose runs Postgres, the API, the web app and Mailpit, which catches every email and sends none on, with live reload. It sets up and migrates the database before the API starts. No cloud account is needed. Playwright runs against the same Compose setup.

### Hosted development

- Work stays local until there is something to demo.
- After that, one small AWS Lightsail VM runs the same Compose setup, which also exercises self-hosting (AI-10).
- Images are built in CI, not on the VM.
- **Demo data only.** This environment has no high availability or point-in-time recovery.
- Check current VM memory, price and backup costs before creating it. The $5 limit is tight.

### Production

Real books require managed Postgres with point-in-time recovery, encryption, and tested restores that include ledger and audit checks (AI-11, AI-12). This will cost more than $5 per month and needs its own budget decision.

### Migrations

Reviewed SQL migrations run as a separate step with the migration role, never from the application role. A setup step, using an administrator connection, creates the database and makes the migration role its owner. All pending migrations run in one transaction under an advisory lock, and there is no undo. Before applying any, the step compares the database's history with the files, and refuses if an applied migration was changed or removed, or a pending one is dated earlier than an applied one. CI tests upgrades from the previous release, the highest version tag (AI-13). Migrations never rewrite posted entries.

Forced RLS also restricts the table owner, and tenant tables have no policy for it. A migration that changes tenant data therefore sees no rows unless it allows for this.

## 12. Open decisions

| # | Decision | Needed before |
|---|---|---|
| 1 | Consolidation rules (PRD question 3) | Consolidation epics |
| 2 | Expected journal volume per entity; only the organisation count is set (PRD question 5) | Performance targets |
| 3 | Security and privacy standards (PRD question 6) | Cloud production |
| 4 | Retention, and personal data in immutable records (PRD question 7) | Fixing the audit record format |
| 5 | Storage for receipts and other files | Expenses epic |
| 6 | Email provider for hosted environments | First hosted environment |
| 7 | PDF generation | Invoicing epic |
| 8 | Whether invoice numbers must have no gaps | Invoicing epic |
| 9 | Where audit hashes are copied, for cloud and self-hosted | Audit epic |
| 10 | Production hosting and budget, including managed PostgreSQL 19 support | First real customer data |
