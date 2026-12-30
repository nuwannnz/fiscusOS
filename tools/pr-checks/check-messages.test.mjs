import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ROOT, VALID_EXAMPLE } from "./constants/pr-checks.mjs";
import { createRepository } from "./helpers/create-repository.mjs";

const script = join(ROOT, "tools/pr-checks/check-messages.mjs");
const invalidMessages = ["add sign-in", "feature: add sign-in", "feat: "];

const check = async (context, { title = VALID_EXAMPLE, commits = [] } = {}) => {
  const repository = await createRepository(context);
  const base = repository.commit();
  commits.forEach((message) => repository.commit(message));
  const head = repository.git("rev-parse", "HEAD");
  const result = repository.run(script, [base, head], { PR_TITLE: title });
  return { ...result, output: result.stdout + result.stderr, repository };
};

const assertAccepted = ({ status, output }) => assert.equal(status, 0, output);

const assertRejected = ({ status, output }) => {
  assert.equal(status, 1, output);
  assert.ok(output.includes(VALID_EXAMPLE), output);
};

test("accepts valid titles and commits", async (context) => {
  for (const title of [VALID_EXAMPLE, "fix(api)!: reject empty port"]) {
    assertAccepted(await check(context, { title, commits: [title] }));
  }
  assertAccepted(
    await check(context, {
      commits: ["ci: add PR checks\n\nCount changed lines.\n\nStory: E0-12"],
    }),
  );
});

test("rejects an invalid title and shows a valid example", async (context) => {
  for (const title of invalidMessages) {
    assertRejected(await check(context, { title }));
  }
});

test("rejects an invalid commit when the title is valid", async (context) => {
  for (const message of invalidMessages) {
    assertRejected(await check(context, { commits: [message] }));
  }
  assertRejected(
    await check(context, { commits: ["add sign-in", VALID_EXAMPLE] }),
  );
  assertRejected(await check(context, { commits: [""] }));
});

test("ignores merge commits", async (context) => {
  const repository = await createRepository(context);
  const base = repository.commit();
  repository.git("switch", "--quiet", "--create", "other");
  repository.commit(VALID_EXAMPLE);
  repository.git("switch", "--quiet", "main");
  repository.git("merge", "--quiet", "--no-ff", "-m", "Merged it", "other");
  const head = repository.git("rev-parse", "HEAD");
  const result = repository.run(script, [base, head], {
    PR_TITLE: VALID_EXAMPLE,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("rejects a title or ordinary commit that only looks like a merge or revert", async (context) => {
  for (const message of [
    "Merge branch 'other'",
    'Revert "feat: add sign-in"',
  ]) {
    assertRejected(await check(context, { title: message }));
    assertRejected(await check(context, { commits: [message] }));
  }
});

test("treats the title as text, not as a command", async (context) => {
  const result = await check(context, {
    title: "feat: add $(touch marker)",
  });
  assertAccepted(result);
  assert.equal(existsSync(join(result.repository.path, "marker")), false);
  assert.equal(existsSync(join(ROOT, "marker")), false);
});
