# fiscusOS

fiscusOS is an open-source, multi-tenant bookkeeping and accounting platform. It aims to be simple to use without dropping the accounting features behind it.

> [!WARNING]
> fiscusOS is not ready for real accounting data. Only the foundation exists, with no accounting features yet.

## Prerequisites

- Git.
- Node 26. The exact version is in [.nvmrc](.nvmrc).
- pnpm, installed with `npm install --global pnpm@12.31.0`.
- A recent version of Docker with Docker Compose, running.
- For the factory tests only: Linux, Bash and `jq`.

## Setup

```bash
git clone https://github.com/nuwannnz/fiscusOS.git
cd fiscusOS
pnpm install --frozen-lockfile
pnpm --filter @fiscus-os/e2e exec playwright install chromium
```

On Linux, if the browser reports missing system libraries, add `--with-deps` to the last command.

## Run

```bash
pnpm dev
```

This starts Postgres, a mail catcher, the API and the web app with live reload. It sets up and migrates the database before the API starts. Open the web app at <http://localhost:5173> and the API health check at <http://localhost:3000/health>. Emails are never delivered: read them at <http://localhost:8025>.

Ctrl+C stops live reload but not the containers. `pnpm dev:down` stops them and keeps the data.

`pnpm dev` also adds these users to the local database. Sign in at <http://localhost:5173/platform/sign-in>:

| Email address | Password | Role |
|---|---|---|
| `admin@example.com` | `local-only-password` | Platform admin |
| `staff@example.com` | `local-only-password` | Platform staff |

They exist only in the Postgres that `pnpm dev` starts. Starting again keeps any changes you made to them. `pnpm dev:seed` adds them while the containers are running.

## Database

`pnpm dev` runs the first two commands for you.

- `pnpm db:setup` creates the database and its migration, application and platform roles, using an administrator connection. It can be run again safely.
- `pnpm db:migrate` applies pending migrations as the migration role. It refuses, and changes nothing, if an applied migration was changed or removed, or if a pending one is dated earlier than one already applied.
- `pnpm db:generate --name <name>` creates a migration after a schema change. Add `--custom` for an empty file to write SQL by hand.

To run them, or the commands below, yourself against the Postgres from `pnpm dev`, set these local-only values:

```bash
export DATABASE_ADMIN_URL=postgres://postgres:local-only@localhost:5432/postgres
export DATABASE_MIGRATION_URL=postgres://fiscus_migration:local-only@localhost:5432/fiscus_os
export DATABASE_APPLICATION_URL=postgres://fiscus_application:local-only@localhost:5432/fiscus_os
export DATABASE_PLATFORM_URL=postgres://fiscus_platform:local-only@localhost:5432/fiscus_os
```

Review the SQL before committing it. There is no undo: fix a mistake with a new migration. Statements that cannot run in a transaction, such as `CREATE INDEX CONCURRENTLY`, are not supported.

## First platform admin

Platform users operate the deployment, and belong to no organisation. `pnpm dev` adds an admin to the local database, so there this command refuses. For any other deployment, create the first one after setting the variables above for its database:

```bash
pnpm platform:create-admin --name "Ada Lovelace" --email ada@example.com
```

It asks for a password of at least 15 characters, without showing it. A script can send the password as the first line of standard input instead. Never put it in the command, where the shell's history would keep it. The command refuses if a platform admin already exists.

The admin signs in at `/platform/sign-in` in the web app.

Once signed in, the admin invites other platform users from the Users page. Each gets an email with a link, which works once, for 72 hours.

A platform user who forgets their password asks for a link on the sign-in page. If email is unavailable, set a new password for an admin with this command, which needs only `DATABASE_PLATFORM_URL`. It asks for the password in the same way, and signs the admin out everywhere:

```bash
pnpm platform:reset-admin-password --email ada@example.com
```

## Email

The API sends emails through any SMTP server. `pnpm dev` sets these for you. Elsewhere, set:

| Setting | Value |
|---|---|
| `SMTP_URL` | The mail server, such as `smtps://user:password@mail.example.com`. Encode special characters in the password, such as `%40` for `@`. |
| `EMAIL_FROM` | The address that emails come from, such as `no-reply@example.com` |
| `WEB_URL` | The address of the web app, without a path, such as `https://books.example.com`. Links in emails start with it. |
| `SMTP_TLS` | Leave it out to refuse an unencrypted connection. `off` allows one, only for a mail server on the same machine or private network. |

## Behind a proxy

Repeated sign-in attempts are slowed down by network address. If the API runs behind a proxy, set `TRUSTED_PROXIES` to the proxy's IP addresses or ranges, separated by commas, such as `10.0.0.0/8`. Without it, everyone behind the proxy shares one address, so one person's attempts slow down the others. List only proxies you control, and keep the `Host` header that the browser sent.

## Test

| Command | Checks | Needs Docker |
|---|---|---|
| `pnpm lint` | Lint rules and import boundaries | No |
| `pnpm format:check` | Formatting | No |
| `pnpm typecheck` | Types | No |
| `pnpm test` | Unit tests | No |
| `pnpm test:integration` | Tests against a temporary Postgres | Yes |
| `pnpm test:upgrade` | Upgrading a database from the previous release | Yes, once a release exists |
| `pnpm test:dev` | The development environment | Yes |
| `pnpm e2e` | Browser and accessibility tests | Yes |
| `pnpm test:lint-rules` | The custom lint rules | No |
| `pnpm test:pr-checks` | The pull request checks | No |
| `pnpm test:release` | The release scripts | No |
| `pnpm test:docs` | README commands and relative links | No |

The factory tests run separately:

```bash
node --test "tools/factory/**/*.test.mjs" ".claude/hooks/**/*.test.mjs"
```

## Other commands

- `pnpm format` formats the code.
- `pnpm release:preview` shows the next version and changelog, and changes nothing.

Maintainers only. Neither command pushes:

- `pnpm release:prepare` creates a release branch and commit, from `develop`.
- `pnpm release:tag` creates the version tag, on `main`.

## Common problems

- **Wrong Node version:** `pnpm install` stops with an unsupported engine error. Switch to the version in [.nvmrc](.nvmrc).
- **Docker not running:** `pnpm dev`, `pnpm test:integration`, `pnpm test:upgrade`, `pnpm test:dev` and `pnpm e2e` fail. Start Docker and retry.
- **Migrating failed:** `pnpm dev` stops before the API starts. Read `docker compose logs migrate`.
- **A migration is refused:** the message names it. Restore an applied file that was changed or removed. Generate an out-of-order one again on the latest `develop`. This also happens after switching to a branch that lacks a migration your local database already has: switch back.
- **The upgrade check cannot find the previous release:** the clone does not have the full history. Run `git fetch --unshallow --tags`.
- **An email was not sent:** look for `Email was not sent` in `docker compose logs api`, which has the reason as a code.
- **The API does not start:** it names each missing or wrong setting. It also needs its database, and refuses `fiscus_application` or `fiscus_platform` if that role has more privileges than it should. Read `docker compose logs api`.
- **Port in use:** the app needs ports 3000, 5173, 5432 and 8025. Choose others like this, which also works with `pnpm e2e`:

  ```bash
  API_PORT=3001 WEB_PORT=5174 POSTGRES_PORT=5433 MAIL_PORT=8026 pnpm dev
  ```

## Read more

- [Project brief](docs/project-brief.md): vision and scope
- [Architecture](docs/architecture.md): stack and design rules
- [Epics](docs/epics/README.md): what is being built
- [Software factory](docs/software-factory.md): how cloud agents build stories
- [Agent guide](AGENTS.md): working rules and coding standards
