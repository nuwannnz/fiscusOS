---
name: Story
about: One story for the software factory, small enough for one pull request
title: 'E0-0. Short name'
---

## Goal

One or two sentences: what is true when this is done.

## Scope

What this story includes.

## Out of scope

What it leaves out, and where that belongs.

## Acceptance criteria

1. Each one can be checked by a test or a command.

## Tests

- Name each test by the behaviour it proves.

## Edge cases

- Inputs or states that are easy to miss, and what should happen.

## Dependencies

- **Stories:** each story that must be merged first, as `#<issue>`, and what this one needs from it.
- **Packages:** each new package, where it is installed, and why. Say if it is not already in the docs.
- **Other:** services, settings, secrets, tools or decisions that must be in place.

Write "None." for any that do not apply.

## Plan

The approach, the order of work, the tests to write first and the commands that prove it is done. The `story-planner` agent writes this, and the factory builds from it.

| File | Change | Added | Deleted |
|---|---|---:|---:|
| `path/to/file.ts` | What changes in it | 0 | 0 |

At most 250 lines in total. One file in each row, without lockfiles, generated files or a total.

## Choices to approve

Choices not already in the docs. Approving the story approves them. Leave this section out if there are none.

## Open questions

Write "None." when all are answered. Anything else blocks approval.
