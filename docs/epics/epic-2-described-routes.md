# Epic 2: Described routes

**Goal:** Every `/v1` request and response is checked against its description.

**Not included:** Sign-in, organisations, accounting, and the items [deferred to the accounting epics](README.md#deferred-to-the-accounting-epics).

**Stories:** [Epic 2 milestone](https://github.com/nuwannnz/fiscusOS/milestone/3)

**Complete when:** a described route refuses a request that does not match, sends only the fields its description lists, and does not compile if its code disagrees with its description.
