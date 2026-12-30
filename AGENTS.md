# fiscusOS: Agent Guide

Shared instructions for any coding agent working in this repository.

## Project

fiscusOS is an open-source, multi-tenant bookkeeping and accounting platform. Read [docs/project-brief.md](docs/project-brief.md) before starting work; it is the source of truth for vision and scope. [docs/PRD.md](docs/PRD.md) holds the detailed first-release requirements; its open questions (section 12) are not yet fully decided. [docs/architecture.md](docs/architecture.md) holds the stack, design rules and open technical decisions. [docs/software-factory.md](docs/software-factory.md) describes how cloud agents build approved epics.

## Current state

The PRD's proposed items have been accepted, and Epics 0 to 15 are approved: their goals and shared rules are in [docs/epics/](docs/epics/README.md), and their stories are GitHub issues, one milestone per epic. Every Epic 0 story has an approved spec; the other epics' stories are drafts. E0-1 added the Nx and pnpm workspace with an empty `packages/core`. Epic 0 is the pilot for the software factory. The tech stack and architecture are decided and recorded in `docs/architecture.md`, whose detailed design is a draft for review. The commands are `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm format`, `pnpm format:check`, `pnpm test`, `pnpm test:integration`, `pnpm test:lint-rules`, `pnpm test:pr-checks`, `pnpm test:release`, `pnpm test:docs`, `pnpm db:setup`, `pnpm db:migrate`, `pnpm db:generate`, `pnpm release:preview`, `pnpm release:prepare` and `pnpm release:tag`. E0-3 added Vitest and fast-check; run one project's tests with `pnpm exec nx run @fiscus-os/core:test --output-style=static`. E0-4 made `pnpm lint` reject imports that break architecture section 3 and projects with wrong tags (rules in `tools/lint-rules/`). E0-5 made `pnpm lint` reject raw `number`, `string` and `bigint` in public `domain` and `application` signatures; the rule reads types, so each module needs a `tsconfig.json` covering `src`. E0-11 added CI, which runs `install`, `lint`, `format:check`, `typecheck`, `test`, `test:integration`, `test:lint-rules`, `test:dev`, `test:pr-checks`, `test:release`, `test:docs` and `e2e` (the `browser tests` job) on every PR to `develop` and every push to it, with `ci` as the combined result. CI also runs the factory tests: `node --test "tools/factory/**/*.test.mjs" ".claude/hooks/**/*.test.mjs"`. E0-6 added `apps/api`, a NestJS app with `GET /health` that needs the `PORT` and `DATABASE_APPLICATION_URL` settings. Build it with `pnpm exec nx run @fiscus-os/api:build` and start it with `PORT=3000 DATABASE_APPLICATION_URL=postgres://fiscus_application:local-only@localhost:5432/fiscus_os pnpm --filter @fiscus-os/api start` against a set-up and migrated database. E0-7 added `apps/web`, a React and Vite placeholder page, built with `pnpm nx build web` into `apps/web/dist/app`. E0-8 added `pnpm dev`, which starts Postgres, the API and the web app in Docker with live reload, `pnpm dev:down` and `pnpm test:dev`; all three need Docker. The ports are 3000, 5173 and 5432, open only to this machine and changed with `API_PORT`, `WEB_PORT` and `POSTGRES_PORT`. The Postgres password `local-only` is a local-only value. Ctrl+C stops live reload but not the containers. E0-9 added `packages/db` and `pnpm test:integration`, which needs Docker and runs tests against a temporary Postgres. Integration tests are named `*.integration.test.ts`, and the Postgres image version comes from `compose.yaml`. E0-10 added `apps/e2e` and `pnpm e2e`, which runs Playwright smoke and accessibility tests against Compose at desktop and phone sizes, needs Docker, and stops only what it started. Install its browser with `pnpm --filter @fiscus-os/e2e exec playwright install chromium`. Failed tests keep traces in `apps/e2e/dist/test-results`, which CI uploads as `playwright-traces`. E0-12 added PR checks in `tools/pr-checks/`: PRs over 1000 changed lines get a warning, and PR titles and commits must follow Conventional Commits. Generated files are marked `linguist-generated` in `.gitattributes` and do not count towards the size. E0-13 added versioning with Nx Release in `tools/release/`: one version for the whole product. `pnpm release:preview` shows the next version and changelog and changes nothing. `pnpm release:prepare` runs on `develop` and creates a local release branch and commit. `pnpm release:tag` runs on `main` and creates the tag locally. Neither pushes. `pnpm test:release` tests them in a temporary copy of the repository. E0-14 added the root `README.md`, the contributor guide, and `tools/docs-checks/`: `pnpm test:docs` checks that the README's `pnpm` commands exist and that relative links in the README and `AGENTS.md` resolve. E1-1 added migrations in `packages/db`: `pnpm db:setup` (needs `DATABASE_ADMIN_URL`, `DATABASE_MIGRATION_URL`, `DATABASE_APPLICATION_URL` and `DATABASE_PLATFORM_URL`) creates the `fiscus_os` database, the `fiscus_migration` role that owns it and the two runtime roles, `pnpm db:migrate` (needs `DATABASE_MIGRATION_URL`) applies migrations as that role, and `pnpm db:generate` creates one with Drizzle Kit. Both names are fixed. The Compose `migrate` service runs setup and migrate before the API starts; the API never migrates. Integration tests get a migrated database from `startMigratedDatabase`. E1-2 added the runtime roles `fiscus_application` and `fiscus_platform`, which have no privileges on new tables or functions, so each story grants what its own tables need. The API connects with `DATABASE_APPLICATION_URL` and refuses to start as any other or stronger role; `DATABASE_PLATFORM_URL` is used only by setup until Epic 5. API tests that need a database are named `*.integration.test.ts`. E1-3 added tenant isolation: a migration provides `current_org_id()` and `protect_tenant_table()`, and `runForOrganisation` in `packages/db` runs work in one transaction for one organisation. Each migration that creates a tenant table calls `protect_tenant_table()` and grants that table's privileges, never `TRUNCATE` (architecture section 7).

## Working rules

- Do not invent requirements, features, or technical decisions. If something is not in the docs or the code, ask the user.
- Stay within the core modules listed in the project brief unless the user asks otherwise.
- Data integrity is the highest priority. Never weaken a ledger, audit or tenant isolation guarantee to simplify code or make a test pass.
- Follow the module layers and import rules in `docs/architecture.md`. Domain-driven design applies to every module.
- Never pass raw numbers or strings through domain or application code. Use concrete types such as `Money` and `AccountId`; convert raw values only at the edges.
- Keep epics and stories lean. One story is one PR of at most 1000 changed lines, including tests, and one epic is at most 5 stories. Split larger work before starting, and never drop tests to fit.
- Log only through the `logger` package, and never log secrets, personal details or financial amounts.
- Use TDD: write a failing test first. Prove database guarantees against real Postgres, not mocks.
- The platform is multi-tenant: consider tenant separation in any design or code that handles data.
- Favour simple, intuitive user experiences, without dropping the accounting features behind them.

## Branches and specs

- `develop` is the default branch. Branch from it and open every PR against it. `main` mirrors production and changes only through a release PR from `develop`, merged by the user with a merge commit.
- Never push directly to `develop` or merge a PR unless the user asks.
- Create, rewrite or split stories with the `create-story` skill (`.claude/skills/create-story/SKILL.md`). It plans each story first, checks that its dependencies are listed, and splits any story estimated at over 1000 changed lines.
- A story is a GitHub issue, and its text is the spec. It needs the `approved` label before implementation. Only the user approves specs: never add `approved` or `factory: go` unless they ask for it by name.
- Start a story's PR description with `Closes #<issue>`, so that merging it closes the story.
- End the commit message of story work with a line such as `Story: E0-1`.

## Coding standards

These apply to all code, including tests. Lint enforces what it can (story E0-2); agents and reviewers enforce the rest.

- **No single-letter variable names.** This includes loop counters, callback parameters and caught errors: `index`, not `i`; `error`, not `e`.
- **Constants, helpers and utils live in their own folders** (`constants/`, `helpers/`, `utils/`), never in the file that uses them. Keep each folder inside the package and layer it serves, so import rules still hold.
- **Comment only when naming cannot explain the code.** Improve the name first. Keep any comment short, and never restate what the code does.

## Keeping docs current

- Project documentation lives in `docs/`.
- When the user makes a decision about the stack, architecture, conventions, or commands, record it here or in `docs/`, and update "Current state" above.
