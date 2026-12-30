#!/bin/bash
# Builds one approved story on this machine, in its own git worktree.
set -euo pipefail

refuse() {
  echo "Cannot start locally: $1" >&2
  exit 1
}

story="${1:-}"
[[ "$story" =~ ^E[0-9]+-[0-9]+$ ]] || refuse "give a story such as E0-1."

project="$(git rev-parse --show-toplevel)"
story_name="story-$(echo "$story" | tr '[:upper:]' '[:lower:]')"
branch="claude/$story_name"
worktree="$project-$story_name"
pnpm_version="$(sed -n 's/^pnpm_version=//p' "$project/tools/factory/cloud-setup.sh")"

installed_node="$(ls -d "$HOME"/.nvm/versions/node/v26.* 2>/dev/null | sort -V | tail -1 || true)"
export PROJECT_NODE="${PROJECT_NODE:-${installed_node:-/opt/node26}}"
export PATH="$PROJECT_NODE/bin:$PATH"
[[ "$(node --version)" == v26.* ]] || refuse "Node 26 is needed. With nvm, run: nvm install 26"
[[ "$(pnpm --version 2>/dev/null)" == "$pnpm_version" ]] ||
  refuse "pnpm $pnpm_version is needed. With Node 26 active, run: npm install --global pnpm@$pnpm_version"
[[ "$(gh repo view --json viewerPermission --jq .viewerPermission 2>/dev/null)" =~ ^(ADMIN|MAINTAIN|WRITE)$ ]] ||
  refuse "the active GitHub account cannot open a PR here. Switch with: gh auth switch"

[[ ! -e "$worktree" ]] || refuse "$worktree already exists."
[[ -z "$(git ls-remote --heads origin "$branch")" ]] || refuse "$story has already started, on branch $branch."

! git show-ref --quiet "refs/heads/$branch" || refuse "a local branch $branch already exists."

git fetch --quiet origin develop
git push --quiet origin "origin/develop:refs/heads/$branch"
git fetch --quiet origin "$branch:refs/remotes/origin/$branch"
git worktree add --quiet --track -b "$branch" "$worktree" "origin/$branch"
echo "Building $story in $worktree"

prompt="$(sed "s#{{story}}#$story#g; s#{{branch}}#$branch#g" "$project/tools/factory/session-prompt.md")"
cd "$worktree"
FACTORY_SESSION=true CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0 \
  claude -p "$prompt" --model opus --permission-mode auto --allowedTools "Workflow(build-story)" < /dev/null
