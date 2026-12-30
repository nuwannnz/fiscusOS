---
name: start-factory
description: Start the software factory on an epic, or continue it, in the cloud or locally. Use only when the user asks to start, run or continue the factory, such as "start factory on epic 0" or "start factory on epic 0 locally".
argument-hint: "[epic number] [locally]"
---

# Start the factory

Epics are GitHub milestones and stories are issues. See `docs/software-factory.md` for the design.

Run it in the cloud unless the user asks for a local run. If the user did not name an epic, ask which one. Run the steps in order and stop at the first problem. Never work around a refusal, add the `approved` label, merge a PR, or switch between cloud and local by yourself.

The active GitHub account must be the repository owner, because the factory ignores labels added by anyone else. If it is not, say so and stop. Do not switch accounts without asking.

## 1. Check the stories

Find the milestone, using epic 0 as the example, then check it:

```bash
gh api "repos/{owner}/{repo}/milestones" --jq '.[] | select(.title | startswith("Epic 0:")) | .number'
node tools/factory/dispatch.mjs <milestone> --check
```

Continue only if it prints `Next issue: <number>`. Otherwise show what it printed and stop.

## 2a. Start in the cloud

Add the go label to that issue. A GitHub Action then starts the session:

```bash
gh api "repos/{owner}/{repo}/issues/<number>/labels" --raw-field "labels[]=factory: go"
```

Within a few minutes the factory comments on the issue with the session link, or with the reason it refused.

## 2b. Start locally

Run this in the background, because a story can take a long time:

```bash
tools/factory/start-local.sh <number>
```

It checks the tools and the GitHub account, reserves the branch, and builds the story in a separate folder next to the project. If it refuses, show the reason and stop. Do not install tools without asking.

When it finishes, check that the PR exists before saying so. If it stopped early, say what is on the branch and in the folder. Do not remove either without asking.

## 3. Report

Give the story, where it is running, and the session link or folder. In the cloud, merging its PR starts the next story. Locally, the same command does.
