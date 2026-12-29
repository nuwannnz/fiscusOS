# fiscusOS: Agent Guide

Shared instructions for any coding agent working in this repository.

## Project

fiscusOS is an open-source, multi-tenant bookkeeping and accounting platform. Read [docs/project-brief.md](docs/project-brief.md) before starting work; it is the source of truth for vision and scope. [docs/PRD.md](docs/PRD.md) holds the detailed first-release requirements; its open questions (section 12) are not yet fully decided. [docs/architecture.md](docs/architecture.md) holds the stack, design rules and open technical decisions.

## Current state

The repository contains documentation only. The PRD's proposed items have been accepted, and Epics 0 to 3 are specified in [docs/epics/](docs/epics/README.md) and approved. Implementation has not started; the first story is E0-1. The tech stack and architecture are decided and recorded in `docs/architecture.md`, whose detailed design is a draft for review. No code has been scaffolded, and build/test commands do not exist yet.

## Working rules

- Do not invent requirements, features, or technical decisions. If something is not in the docs or the code, ask the user.
- Stay within the core modules listed in the project brief unless the user asks otherwise.
- Data integrity is the highest priority. Never weaken a ledger, audit or tenant isolation guarantee to simplify code or make a test pass.
- Follow the module layers and import rules in `docs/architecture.md`. Domain-driven design applies to every module.
- Never pass raw numbers or strings through domain or application code. Use concrete types such as `Money` and `AccountId`; convert raw values only at the edges.
- Keep epics and stories lean. One story is one PR of around 200 changed lines at most; split larger work before starting, and never drop tests to fit.
- Log only through the `logger` package, and never log secrets, personal details or financial amounts.
- Use TDD: write a failing test first. Prove database guarantees against real Postgres, not mocks.
- The platform is multi-tenant: consider tenant separation in any design or code that handles data.
- Favour simple, intuitive user experiences, without dropping the accounting features behind them.

## Keeping docs current

- Project documentation lives in `docs/`.
- When the user makes a decision about the stack, architecture, conventions, or commands, record it here or in `docs/`, and update "Current state" above.
