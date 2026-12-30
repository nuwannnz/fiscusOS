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

This starts Postgres, the API and the web app with live reload. Open the web app at <http://localhost:5173> and the API health check at <http://localhost:3000/health>.

Ctrl+C stops live reload but not the containers. `pnpm dev:down` stops them and keeps the data.

## Test

| Command | Checks | Needs Docker |
|---|---|---|
| `pnpm lint` | Lint rules and import boundaries | No |
| `pnpm format:check` | Formatting | No |
| `pnpm typecheck` | Types | No |
| `pnpm test` | Unit tests | No |
| `pnpm test:integration` | Tests against a temporary Postgres | Yes |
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
- **Docker not running:** `pnpm dev`, `pnpm test:integration`, `pnpm test:dev` and `pnpm e2e` fail. Start Docker and retry.
- **Port in use:** the app needs ports 3000, 5173 and 5432. Choose others like this, which also works with `pnpm e2e`:

  ```bash
  API_PORT=3001 WEB_PORT=5174 POSTGRES_PORT=5433 pnpm dev
  ```

## Read more

- [Project brief](docs/project-brief.md): vision and scope
- [Architecture](docs/architecture.md): stack and design rules
- [Epics](docs/epics/README.md): what is being built
- [Software factory](docs/software-factory.md): how cloud agents build stories
- [Agent guide](AGENTS.md): working rules and coding standards
