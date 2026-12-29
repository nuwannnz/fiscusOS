# Epic 0: Project Foundation

**Goal:** Anyone can clone, run and test the project, and automated checks protect the architecture.

**Not included:** Business features, database tables, design system, cloud hosting.

| Story | Accepted when |
|---|---|
| **E0-1. Workspace** | Git, Nx and pnpm are set up with strict TypeScript and pinned versions. One command installs a fresh clone |
| **E0-2. Lint and format** | One command each. Prettier formats. Lint rejects single-letter variable names, and constants defined outside a `constants/` folder. Tests prove it |
| **E0-3. Unit tests** | One command runs Vitest, with one unit and one property-based example |
| **E0-4. Module boundaries** | Imports follow architecture section 3, and `core` has no runtime dependencies. Tests prove that violations fail |
| **E0-5. Raw value rule** | Lint rejects raw `number`, `string` and `bigint` in public domain and application signatures. Tests prove it |
| **E0-6. Minimal API** | Starts, reports its health, and stops with a clear error if configuration is invalid |
| **E0-7. Minimal web app** | Builds and shows a placeholder page |
| **E0-8. Docker Compose** | One command starts Postgres, API and web with live reload. No secrets are committed |
| **E0-9. Integration tests** | One command tests against a temporary Postgres 19 and cleans up |
| **E0-10. Playwright** | One command runs a smoke and accessibility test against Compose. Failures keep a trace |
| **E0-11. CI** | Every check runs, in parallel where independent. Any failure is clearly shown. During the pilot it warns only; enforced blocking is needed before automatic merging |
| **E0-12. PR checks** | CI warns above 200 changed lines and checks Conventional Commits |
| **E0-13. Versioning** | Nx Release creates one product version, changelog and tag, starting at `0.1.0`. Nothing publishes automatically |
| **E0-14. Contributor guide** | README covers setup and commands. `AGENTS.md` is current |

**Complete when:** a fresh clone can be started and fully tested using only the README, and CI passes.
