# Epic 1: Database and tenant isolation

**Goal:** The database can be migrated safely, and one organisation can never reach another's data.

**Not included:** Sign-in, organisations, accounting, and the items [deferred to the accounting epics](README.md#deferred-to-the-accounting-epics).

**Stories:** [Epic 1 milestone](https://github.com/nuwannnz/fiscusOS/milestone/2)

**Complete when:** tenant isolation tests pass on real Postgres, and CI fails if a tenant table is unprotected.
