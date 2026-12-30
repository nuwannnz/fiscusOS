---
name: create-story
description: Create, rewrite or split stories as GitHub issues, checking each one's implementation plan, dependencies and size first. Use whenever the user asks to write, add, detail, plan or split a story or an epic's stories.
argument-hint: "[what the story should do, or an issue number]"
---

# Create a story

Epics are GitHub milestones and stories are issues. See `docs/software-factory.md` for the design and `docs/epics/README.md` for the rules.

Two limits apply:

- **A story is at most 1000 changed lines**: added plus deleted, including tests, leaving out lockfiles and generated files.
- **An epic is at most 5 stories**, counting closed ones.

Never add the `approved` or `factory: go` labels. Do not invent requirements: put anything undecided under "Open questions", or ask the user.

## 1. Draft

Read the epic's file in `docs/epics/`, the PRD and architecture parts the story touches, and the epic's existing stories. Write the spec with the sections in `.github/ISSUE_TEMPLATE/story.md`. Do not create the issue yet.

Fill in "Dependencies" from what the story uses, not from its place in the epic. Look for stories in every epic, not only this one.

For an existing issue, start from its text. Do not change a story that is closed or labelled `factory: building`.

## 2. Check the plan

Give the full draft to the `planner` agent. Say that it is a draft, and name the stories it depends on that are not built yet, so the planner treats their results as existing. Ask for the plan, everything the work depends on, and the per-file estimate. Add up its added and deleted lines yourself.

- **1000 lines or fewer:** continue.
- **Over 1000 lines:** split the story, then plan every part again. Repeat until each part fits. If it cannot sensibly be split, ask the user to approve a higher limit, and record only that exception under "Choices to approve".
- **Blocked for another reason:** fix the draft from the docs, or ask the user.

Do not write a smaller line limit in a spec.

Each part of a split must:

- have its own goal, acceptance criteria and tests
- leave `develop` working when merged alone
- together with the others, cover everything in the original

Never make a story fit by dropping tests, edge cases or acceptance criteria.

## 3. Check the dependencies

Compare the planner's list with the draft's "Dependencies" section, for every part if the story was split. Add what is missing and remove what is not needed. Then check each one:

- **Stories:** the issue exists, and its spec or summary really provides what this story needs. If no story provides it, propose one to the user. Stories must not depend on each other in a circle, or on a later epic.
- **Packages:** look for the package in the workspace's `package.json` files and `docs/architecture.md`. If it is in neither, confirm that it exists and is maintained, then list it under "Choices to approve".
- **Other:** each service, setting, secret or tool already exists, is added by this story, or comes from a story listed here. Name secrets, but never write their values.

If a dependency was missing, check that the estimate still holds. Do not create the issue while a dependency is unknown: ask the user, or put it under "Open questions".

## 4. Check the epic

Count the milestone's stories, open and closed, using milestone 2 as the example:

```bash
gh api --paginate "repos/{owner}/{repo}/issues?milestone=2&state=all&per_page=100" --jq '.[] | select(.pull_request | not) | "#\(.number) \(.state) \(.title)"'
```

If the epic would have more than 5 stories with the new ones, stop. Propose how to divide it into epics that each have their own outcome, and let the user decide. Never merge stories past 1000 lines to fit.

If the epic is already over the limit, rewriting one of its stories without adding any is fine.

## 5. Create the issues

- Number new stories after the highest in the epic. Never reuse or change an existing story's number.
- When splitting an existing issue, keep it as the first part and create new issues for the rest. If it is approved, ask the user first, because editing it removes the approval.
- Set the milestone, and add a "Blocked by" link for every open story listed under "Dependencies". The factory reads the links, not the text, so the two must match. If other stories were blocked by a split one, link them to the part they need.

A "Blocked by" link needs the blocker's `id`, not its number:

```bash
gh api "repos/{owner}/{repo}/issues/<blocker>" --jq .id
gh api "repos/{owner}/{repo}/issues/<story>/dependencies/blocked_by" --field issue_id=<id>
```

## 6. Report

List each story with its link, its estimate, what blocks it and any new packages. Say which stories were split and why, how many stories the epic now has, and any open questions. Remind the user that each story needs their approval.
