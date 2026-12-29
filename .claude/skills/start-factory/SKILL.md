---
name: start-factory
description: Start the software factory on an epic, or continue it with the next story. Use only when the user asks to start, run or continue the factory, such as "start factory on epic 0".
argument-hint: "[epic number]"
---

# Start the factory

Start one cloud session for the next story in the epic. See `docs/software-factory.md` for the design.

If the user did not name an epic, ask which one. Run the steps in order and stop at the first problem. Never work around a refusal, approve a spec or merge a PR.

## 1. Check the specs

```bash
node tools/factory/check-readiness.mjs <epic>
```

If it fails, show every problem it lists and stop. If every story has merged, say so and stop. Otherwise use the story it names.

## 2. Check that the story is not already running

The story's branch is `claude/story-<story in lower case>`, such as `claude/story-e0-1`.

```bash
git ls-remote --exit-code --heads origin claude/story-e0-1
```

- Exit code 2 means the branch does not exist. Continue.
- Exit code 0 means the story was already started. Say so, name the branch and stop.
- Anything else is an error. Show it and stop.

## 3. Check the local checkout

The cloud session clones the current branch. The current branch must be `develop`, with no uncommitted changes, at the same commit as `origin/develop`. If not, say what differs and stop. Do not switch branches or discard anything.

## 4. Reserve the branch and start the session

Creating the branch first stops a second run from starting the same story.

```bash
git push origin origin/develop:refs/heads/claude/story-e0-1
```

```bash
claude --model opus --cloud "<prompt>"
```

Use this prompt, with the story and branch filled in:

> Build story E0-1 for the software factory. Fetch and check out the existing branch claude/story-e0-1, and keep all work on it. Run the saved workflow build-story with args {"story": "E0-1", "branch": "claude/story-e0-1"}. Do not edit files yourself.
>
> If the result is "ready", check that the branch is pushed, then open a PR from it to develop. Use the built-in GitHub tools or `gh api`, because `gh pr` does not work here. Give it a Conventional Commits title. In the body, give the story, a short summary, each check with its exit code, the number of fix rounds and a link to this session. Do not merge it.
>
> If the result is "blocked", do not open a PR. Push any committed work, then report the reason and what decision is needed.
>
> If the workflow cannot run, say why. Then call the planner, builder and reviewer agents yourself, in the same order and with the same limits as .claude/workflows/build-story.js.

If the session does not start, say so, and that the branch `claude/story-e0-1` must be deleted before trying again. Do not delete it without asking.

## 5. Report

Give the story, the session link, and that the same command starts the next story once this PR is merged.
