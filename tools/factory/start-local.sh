#!/bin/bash
# Builds one approved story on this machine, in its own git worktree.
set -euo pipefail

refuse() {
  echo "Cannot start locally: $1" >&2
  exit 1
}

issue="${1:-}"
[[ "$issue" =~ ^[0-9]+$ ]] || refuse "give an issue number, such as 12."

project="$(git rev-parse --show-toplevel)"
pnpm_version="$(sed -n 's/^pnpm_version=//p' "$project/tools/factory/cloud-setup.sh")"

installed_node="$(ls -d "$HOME"/.nvm/versions/node/v26.* 2>/dev/null | sort -V | tail -1 || true)"
export PROJECT_NODE="${PROJECT_NODE:-${installed_node:-/opt/node26}}"
export PATH="$PROJECT_NODE/bin:$PATH"
[[ "$(node --version)" == v26.* ]] || refuse "Node 26 is needed. With nvm, run: nvm install 26"
[[ "$(pnpm --version 2>/dev/null)" == "$pnpm_version" ]] ||
  refuse "pnpm $pnpm_version is needed. With Node 26 active, run: npm install --global pnpm@$pnpm_version"
[[ "$(gh repo view --json viewerPermission --jq .viewerPermission 2>/dev/null)" =~ ^(ADMIN|MAINTAIN|WRITE)$ ]] ||
  refuse "the active GitHub account cannot open a PR here. Switch with: gh auth switch"

spec="$(node "$project/tools/factory/fetch-spec.mjs" "$issue")" || refuse "issue $issue is not ready."
branch="$(node -p 'JSON.parse(process.argv[1]).branch' "$spec")"
worktree="$project-${branch#claude/}"

[[ ! -e "$worktree" ]] || refuse "$worktree already exists."
[[ -z "$(git ls-remote --heads origin "$branch")" ]] || refuse "issue $issue has already started, on branch $branch."
! git show-ref --quiet "refs/heads/$branch" || refuse "a local branch $branch already exists."

git fetch --quiet origin develop
git push --quiet origin "origin/develop:refs/heads/$branch"
git fetch --quiet origin "$branch:refs/remotes/origin/$branch"
git worktree add --quiet --track -b "$branch" "$worktree" "origin/$branch"
gh api --silent "repos/{owner}/{repo}/issues/$issue/labels" --raw-field "labels[]=factory: building"
echo "Building issue $issue in $worktree"

cd "$worktree"
FACTORY_SESSION=true CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0 \
  claude -p "$(cat tools/factory/session-prompt.md)

issue: $issue" --model opus --permission-mode auto --allowedTools "Workflow(build-story)" < /dev/null
