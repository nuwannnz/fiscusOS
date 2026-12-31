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

This estimate only shows whether to split. The one that counts is made last, in step 5.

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

Do not create the issue while a dependency is unknown: ask the user, or put it under "Open questions".

## 4. Check the epic

Count the milestone's stories, open and closed, using milestone 2 as the example:

```bash
gh api --paginate "repos/{owner}/{repo}/issues?milestone=2&state=all&per_page=100" --jq '.[] | select(.pull_request | not) | "#\(.number) \(.state) \(.title)"'
```

If the epic would have more than 5 stories with the new ones, stop. Propose how to divide it into epics that each have their own outcome, and let the user decide. Never merge stories past 1000 lines to fit.

If the epic is already over the limit, rewriting one of its stories without adding any is fine.

## 5. Check the final size

Do this last, once every other change to the text is made. Checks, tests and edge cases added after an estimate make it wrong, and the factory then stops the story.

Give the exact text you will publish to a new `planner` agent for each story, including existing stories whose text you changed. Do not tell it the earlier estimate. Add up the lines yourself.

- **1000 lines or fewer:** publish that text unchanged. Only filling in issue numbers is allowed.
- **Over 1000 lines:** go back to step 2 and split.
- **Any other change to the text, however small:** repeat this step for that story.

If the planner suggests wording that a builder does not need, leave the text alone and mention it in the report.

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

List each story with its link, its estimate from step 5, what blocks it and any new packages. Say which stories were split and why, how many stories the epic now has, and any open questions. Remind the user that each story needs their approval.
