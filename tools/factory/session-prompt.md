Build story {{story}} for the software factory. Work only on the existing branch {{branch}}: check it out if it is not already. Run the saved workflow build-story with args {"story": "{{story}}", "branch": "{{branch}}"}. Do not edit files yourself.

If the result is "ready", check that the branch is pushed, then open a PR from it to develop. In a cloud session, use the built-in GitHub tools or `gh api`, because `gh pr` does not work there. Locally, use `gh pr create`. Give it a Conventional Commits title. In the body, give the story, a short summary, each check with its exit code, the number of fix rounds and, in a cloud session, a link to it. Do not merge it.

If the result is "blocked", do not open a PR. Push any committed work, then report the reason and what decision is needed.

If the workflow cannot run, say why. Then call the planner, builder and reviewer agents yourself, in the same order and with the same limits as .claude/workflows/build-story.js.
