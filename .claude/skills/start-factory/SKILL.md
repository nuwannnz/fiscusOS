---
name: start-factory
description: Start the software factory on an epic, or continue it with the next story, in the cloud or locally. Use only when the user asks to start, run or continue the factory, such as "start factory on epic 0" or "start factory on epic 0 locally".
argument-hint: "[epic number] [locally]"
---

# Start the factory

Start one session for the next story in the epic. See `docs/software-factory.md` for the design.

Run it in the cloud unless the user asks for a local run. If the user did not name an epic, ask which one. Run the steps in order and stop at the first problem. Never work around a refusal, approve a spec, merge a PR, or switch between cloud and local by yourself.

## 1. Check the specs

```bash
node tools/factory/check-readiness.mjs <epic>
```

If it fails, show every problem it lists and stop. If every story has merged, say so and stop. Otherwise use the story it names.

The story's branch is `claude/story-<story in lower case>`. The commands below use E0-1 as the example.

## 2a. Start in the cloud

1. Check that the story is not already running:

   ```bash
   git ls-remote --exit-code --heads origin claude/story-e0-1
   ```

   Exit code 2 means it is not, so continue. Exit code 0 means it already started: name the branch and stop. Anything else is an error: show it and stop.

2. The cloud session clones the current branch. It must be `develop`, with no uncommitted changes, at the same commit as `origin/develop`. If not, say what differs and stop. Do not switch branches or discard anything.

3. Reserve the branch, so that a second run cannot start the same story:

   ```bash
   git push origin origin/develop:refs/heads/claude/story-e0-1
   ```

4. Start the session:

   ```bash
   claude --model opus --cloud "$(sed 's#{{story}}#E0-1#g; s#{{branch}}#claude/story-e0-1#g' tools/factory/session-prompt.md)"
   ```

If the session does not start, say so, and that the branch must be deleted before trying again. Do not delete it without asking.

## 2b. Start locally

Run this in the background, because a story can take a long time:

```bash
tools/factory/start-local.sh E0-1
```

It checks the tools and the GitHub account, reserves the branch, and builds the story in a separate folder next to the project. If it refuses, show the reason and stop. Do not install tools or switch accounts without asking.

When it finishes, check that the PR exists before saying so. If it stopped early, say what is on the branch and in the folder. Do not remove either without asking.

## 3. Report

Give the story, where it is running, and the session link or folder. Say that the same command starts the next story once this PR is merged.
