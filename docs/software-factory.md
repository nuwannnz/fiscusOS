# fiscusOS: Software Factory

| | |
|---|---|
| Status | Draft for review |
| Date | 2026-12-29 |
| Scope | Building approved epics with cloud agents, starting with Epic 0 as the pilot |

The factory turns an approved epic into pull requests. Each story is built by agents in its own cloud VM. People decide what to build and what to merge.

Items marked **[P]** are proposals to confirm during the pilot.

## 1. Decisions

| Area | Decision |
|---|---|
| Branches | `develop` is the default branch and receives every PR. `main` mirrors production. GitHub requires a PR for both, including from admins, and blocks force pushes and deletion |
| Releases | The product owner merges a PR from `develop` to `main` with a merge commit, then tags `main` |
| Release unit | One whole epic, once every story has an approved spec |
| Start | The product owner says "start factory on epic 0" |
| Isolation | One Claude Code cloud session, and so one VM, per story. A story can also run locally, in its own git worktree |
| Models | Opus plans and reviews. Sonnet writes code. Haiku makes mechanical edits only |
| Review | A fresh agent that did not write the code |
| Merging | The product owner merges everything during the pilot. Later, low-risk PRs merge automatically, decided by file path |
| Plan | Claude Pro, so one story at a time |

## 2. From epic to merged PR

1. The product owner approves a spec for every story in the epic.
2. "Start factory on epic N" runs the spec check. If anything is missing, it lists the gaps and starts nothing.
3. It starts one cloud session for the next story whose dependencies have merged.
4. The session builds the story and opens a PR to `develop`, or stops and says what blocked it.
5. The product owner reviews and merges, then gives the same command to start the next story.

## 3. Specs

Each story has one file, such as `docs/specs/E0-1.md`, based on `docs/specs/TEMPLATE.md`. Its header holds the story ID, a status of `draft` or `approved`, and the stories it depends on.

- **Only the product owner approves a spec**, by merging the change that sets it to `approved`. Agents never do.
- An open question or a **[P]** marker blocks approval.
- An approved spec that needs to change goes back through a PR.

The spec check is a script, `tools/factory/check-readiness.mjs`, so no model decides whether the factory may start. It reads `develop` on GitHub, not local files.

A story counts as merged when a commit on `develop` has the line `Story: E0-1` in its message. Merge commits and squash merges must both keep that line.

## 4. Building a story

A workflow script, `.claude/workflows/build-story.js`, controls the order, the retries and the limits.

| Step | Agent | Model | Edit tools |
|---|---|---|---|
| Plan the change and list the tests | `planner` | Opus | No |
| Write failing tests, then the code | `builder` | Sonnet | Yes |
| Review against the spec, with fresh context, and run every check | `reviewer` | Opus | No |
| Fix findings, at most 2 rounds | `builder`, started fresh | Sonnet, or Haiku if every finding is mechanical | Yes |

The main session then opens the PR with the test evidence.

- **Agents are separated by permission and model, not by persona.** There are no backend, database or test specialists. Shared rules stay in `AGENTS.md`, which every agent reads. Add a specialist only if the pilot shows the same kind of mistake repeating.
- **Keeping Opus out of the code.** The agent files withhold edit tools, and a hook rejects edits from anyone but `builder`. The hook applies only in factory sessions, so ordinary local work is unaffected. Shell commands can still write files, so this is a guardrail, not a guarantee.
- **Work is pushed regularly**, because a reclaimed VM loses unpushed changes.

### Running locally

"Start factory on epic 0 locally" runs the same spec check, workflow, agents and limits on your machine, through `tools/factory/start-local.sh`.

- **It needs** Node 26, the pinned pnpm, and a GitHub account that can open PRs here. Docker is needed from E0-8 onwards.
- **It works in a separate folder** next to the project, such as `fiscusOS-story-e0-1`, so your checkout is not touched. Remove the folder after the PR is merged.
- **It is less isolated than the cloud.** Agents run commands as you, with access to your files and accounts. Claude Code's auto mode checks their actions, but a separate folder is not a sandbox. Prefer the cloud.
- **Keep the machine awake.** Closing the session stops the work, though pushed commits are safe.
- Local and cloud runs use the same branch names, so a story cannot start in both.

### When a story stops

The session stops and reports, instead of guessing, when:

- the spec is ambiguous or conflicts with the architecture
- findings remain after 2 fix rounds
- the change will clearly exceed about 200 lines
- an agent fails or a usage limit is reached

## 5. Environment

- Cloud VMs include Docker and an older Postgres. Tests use Postgres 19 in Docker.
- `tools/factory/cloud-setup.sh` installs the pinned Node and pnpm. Paste it into the cloud environment's setup script, and add `nodejs.org` to the allowed domains. After changing the file, paste it again.
- A session-start hook puts that Node ahead of the VM's own Node 22. It does nothing in local sessions.
- `.claude/settings.json` turns workflows on, because they are off by default on Pro. Cloud sessions do not read personal settings.
- GitHub's `gh pr` commands do not work in cloud sessions. PRs are opened with Claude's built-in GitHub tools or GitHub's REST API.
- No production secrets are ever added to the environment.

## 6. After the pilot **[P]**

- **Automatic chaining.** A GitHub Action with no AI starts the next story after each merge, through a Claude routine. Routines are a research preview.
- **Automatic merging.** A required check classifies the changed paths. Unknown paths count as high risk.

These always wait for the product owner:

- `packages/db`, `packages/core`, `packages/logger`, and the `identity`, `ledger` and `audit` modules
- migrations, dependencies, CI, lint and boundary rules
- `.claude/`, `tools/factory/`, `docs/`, `AGENTS.md` and `CLAUDE.md`
- changes to existing tests

## 7. Evidence

| Finding | Source | Strength |
|---|---|---|
| Published factories share approved specs, a repository context file and a separate reviewer | [Ona](https://ona.com/stories/software-factory-what-we-learned), [Augment](https://augmentcode.com/blog/beyond-ai-coding-agents-how-we-built-augments-software-factory), [LaunchDarkly](https://launchdarkly.com/blog/build-a-software-factory-small-enough-to-understand/) | Vendors describing their own work |
| Agents overrate their own work, so a separate reviewer helps. It is wasted on work the model already does reliably | [Anthropic, harness design](https://www.anthropic.com/engineering/harness-design-long-running-apps) | Vendor engineering report |
| Generic subagents added 1.2 to 4.7 points on random tasks, at 2.6 to 3.8 times the cost | [UIUC study](https://arxiv.org/abs/2611.33893) | Preprint, mostly GPT models |
| Haiku subagents on coding cut cost by 32% and the pass rate by about 4 points | [Anthropic, cost guide](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence) | Internal benchmark |
| For one dependent chain of work, the stronger model alone at lower effort beat delegating | Same guide | Measured on earlier models |

No study found shows that role specialists beat generic agents. The last row questions the Opus and Sonnet split for small stories, so the pilot should compare it with Opus alone on one story.

## 8. Risks

| Risk | Response |
|---|---|
| GitHub requires a PR for `develop` and `main`, but does not yet require CI to pass, and an agent could still merge its own PR | During the pilot, the product owner merges every PR and checks CI first. Require the `ci` check once E0-11 has merged |
| Pro's limits run out mid-story | One story at a time; record usage in the pilot |
| Agents weaken tests or checks to pass | The reviewer looks for this, and the product owner reviews every such change |
| Agents' commits carry the product owner's GitHub identity, so a required approval could lock them out | Use a required check and manual merging instead |
| Merges made with GitHub's default Actions token do not trigger other workflows | Automatic merging needs an app token |

## 9. Pilot

Epic 0, starting with E0-1, E0-2, E0-3 and E0-11. CI comes early because it is the factory's main gate. Review the results before continuing.

**Record for each story:** usage, time, fix rounds, real problems the reviewer found, and corrections the product owner made.

**Prove:**

- Cloud sessions run the workflow on Pro without a prompt.
- Each agent uses its own model and tools, and the hook blocks edits by the others.
- Docker, Postgres 19 and Playwright work in the VM.
- A story that hits a usage limit can be resumed without losing work.

If workflows do not run in the cloud, the main session calls the same three agents in order.

## 10. Open decisions

| # | Decision | Needed before |
|---|---|---|
| 1 | How a stopped story notifies the product owner, beyond the session itself | Automatic chaining |
| 2 | Whether Claude Pro is enough | After the pilot |
