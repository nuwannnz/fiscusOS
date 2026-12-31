---
name: create-story
description: Create, rewrite or split stories as GitHub issues, planning each one before it is written, and splitting any over 250 changed lines. Use whenever the user asks to write, add, detail, plan or split a story or an epic's stories.
argument-hint: "[what the story should do, or an issue number]"
---

# Create a story

Epics are GitHub milestones and stories are issues. See `docs/software-factory.md` for the design and `docs/epics/README.md` for the rules.

Two limits apply, without exceptions:

- **A story is at most 250 changed lines**: added plus deleted, including tests, leaving out lockfiles and generated files.
- **An epic is at most 8 stories**, counting closed ones.

The plan comes before the spec. It is part of the story, so the user approves both together, and the factory builds from it.

Never add the `approved` or `factory: go` labels. Do not invent requirements: put anything undecided under "Open questions", or ask the user.

## 1. Outline

Read the epic's file in `docs/epics/`, the PRD and architecture parts the story touches, and the epic's existing stories. Outline each story: its goal, scope, acceptance criteria and dependencies. Do not write the spec yet.

Find the dependencies from what the story uses, not from its place in the epic. Look for stories in every epic, not only this one.

For an existing issue, start from its text. Do not change a story that is closed or labelled `factory: building`.

## 2. Plan

Give the outline to a `story-planner` agent. The agent cannot read GitHub, so include the text of the stories it depends on that are not built yet, and the numbers and names of the epic's stories. It reviews the outline, plans the changes file by file, and splits the story if it is over 250 lines.

- **Questions or conflicts:** answer them from the docs, or ask the user. Then send the answers to the same agent, so that it updates the plan.
- **A split:** check that the parts together cover the whole outline, and that each has its own goal and tests and leaves `develop` working. If not, send it back.

Never make a story fit by dropping tests, edge cases or acceptance criteria, or by changing the planner's numbers.

## 3. Check the dependencies

Check everything the planner listed, for every story:

- **Stories:** the issue exists, and its spec or summary really provides what this story needs. If no story provides it, propose one to the user. Stories must not depend on each other in a circle, or on a later epic.
- **Packages:** look for the package in the workspace's `package.json` files and `docs/architecture.md`. If it is in neither, confirm that it exists and is maintained, then list it under "Choices to approve".
- **Other:** each service, setting, secret or tool already exists, is added by this story, or comes from a story listed here. Name secrets, but never write their values.

Do not create the issue while a dependency is unknown: ask the user, or put it under "Open questions".

## 4. Check the epic

Count the milestone's stories, open and closed, using milestone 2 as the example:

```bash
gh api --paginate "repos/{owner}/{repo}/issues?milestone=2&state=all&per_page=100" --jq '.[] | select(.pull_request | not) | "#\(.number) \(.state) \(.title)"'
```

If the epic would have more than 8 stories with the new ones, stop. Propose how to divide it into epics that each have their own outcome, and let the user decide. Never merge stories past 250 lines to fit.

If the epic is already over the limit, rewriting one of its stories without adding any is fine.

## 5. Write the story

Write the spec from the plan, with the sections in `.github/ISSUE_TEMPLATE/story.md`. Copy the planner's plan into "Plan" unchanged, including its table.

Then check the finished text, because a test or criterion added after the plan makes the plan wrong:

1. Give the exact text to the same `story-planner` agent, and ask it to check the spec against its plan. If the plan must change, copy the corrected plan in. If the story must be split, go back to step 3 with the parts.
2. Save the text to a temporary file and run `node tools/factory/check-story.mjs <file>`. The factory makes the same checks. Fix what it reports, never by changing a number yourself.

Publish that text unchanged. Only filling in issue numbers is allowed. After any other change, repeat both checks.

## 6. Create the issues

- Number new stories after the highest in the epic. Never reuse or change an existing story's number.
- When splitting an existing issue, keep it as the first part and create new issues for the rest. If it is approved, ask the user first, because editing it removes the approval.
- Set the milestone, and add a "Blocked by" link for every open story listed under "Dependencies". The factory reads the links, not the text, so the two must match. If other stories were blocked by a split one, link them to the part they need.

A "Blocked by" link needs the blocker's `id`, not its number:

```bash
gh api "repos/{owner}/{repo}/issues/<blocker>" --jq .id
gh api "repos/{owner}/{repo}/issues/<story>/dependencies/blocked_by" --field issue_id=<id>
```

Add every new issue to the project board, in Backlog. GitHub does not do this by itself. The `gh` account needs the `project` scope:

```bash
gh project list --owner <owner>
gh project field-list <board> --owner <owner> --format json --jq '.fields[] | select(.name == "Status") | .id, (.options[] | select(.name == "Backlog") | .id)'
gh project item-add <board> --owner <owner> --url <issue URL> --format json --jq .id
gh project item-edit --project-id <board id> --id <item id> --field-id <Status id> --single-select-option-id <Backlog id>
```

Then check that every open story in the milestone is on the board. This prints the ones that are not:

```bash
gh issue list --milestone "<milestone title>" --limit 100 --json number,title,projectItems --jq '.[] | select(.projectItems | length == 0) | "#\(.number) \(.title)"'
```

## 7. Report

List each story with its link, the changed lines in its plan, what blocks it and any new packages. Say which stories were split and why, how many stories the epic now has, and any open questions. Remind the user that each story needs their approval.
