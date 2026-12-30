import assert from "node:assert/strict";
import { appendFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { createReleaseRepository } from "./helpers/create-release-repository.mjs";

const createUnreleased = async (context) => {
  const repository = await createReleaseRepository(context);
  await repository.commit("feat: add sign-in");
  repository.push();
  return repository;
};

const createMerged = async (context) => {
  const repository = await createUnreleased(context);
  const result = repository.run("prepare");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  repository.mergeRelease("release/v0.1.0");
  return repository;
};

const readState = (repository) => ({
  head: repository.git("rev-parse", "HEAD"),
  branch: repository.git("branch", "--show-current"),
  // Remote-tracking refs may move, because the commands fetch.
  refs: repository.git("for-each-ref", "refs/heads", "refs/tags"),
  status: repository.git("status", "--porcelain"),
});

const assertRefused = (repository, script, message) => {
  const before = readState(repository);
  const result = repository.run(script);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, message);
  assert.deepEqual(readState(repository), before);
};

const assertRefusesUncommitted = async (repository, script) => {
  const untracked = join(repository.path, "untracked.txt");
  await writeFile(untracked, "new\n");
  assertRefused(repository, script, /uncommitted changes/);
  repository.git("clean", "--quiet", "--force");
  await appendFile(join(repository.path, "history.txt"), "changed\n");
  assertRefused(repository, script, /uncommitted changes/);
};

const assertRefusesUnsynced = async (repository, script, branch) => {
  const message = new RegExp(`${branch} does not match GitHub`);
  const pushed = repository.git("rev-parse", "HEAD");
  const local = await repository.commit("fix: not pushed");
  assertRefused(repository, script, message);

  repository.push(branch);
  repository.git("reset", "--quiet", "--hard", pushed);
  // Stale, so that only a fetch shows that GitHub moved on.
  repository.git("update-ref", `refs/remotes/origin/${branch}`, pushed);
  assertRefused(repository, script, message);

  await repository.commit("fix: diverged");
  assert.notEqual(repository.git("rev-parse", "HEAD"), local);
  assertRefused(repository, script, message);
};

test("preparing with no releasable commits says so and creates nothing", async (context) => {
  const repository = await createMerged(context);
  assert.equal(repository.run("tag").status, 0);
  repository.git("switch", "--quiet", "develop");
  await repository.commit("chore: tidy");
  repository.push();
  const before = readState(repository);

  const result = repository.run("prepare");

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /No releasable commits since v0\.1\.0/);
  assert.deepEqual(readState(repository), before);
});

test("preparing refuses uncommitted changes", async (context) => {
  const repository = await createUnreleased(context);
  await assertRefusesUncommitted(repository, "prepare");
});

test("preparing refuses any branch but develop", async (context) => {
  const repository = await createUnreleased(context);
  repository.git("switch", "--quiet", "--create", "other");
  assertRefused(repository, "prepare", /Switch to develop/);
});

test("preparing refuses when develop is ahead of or behind GitHub", async (context) => {
  const repository = await createUnreleased(context);
  await assertRefusesUnsynced(repository, "prepare", "develop");
});

test("tagging refuses uncommitted changes", async (context) => {
  const repository = await createMerged(context);
  await assertRefusesUncommitted(repository, "tag");
});

test("tagging refuses any branch but main", async (context) => {
  const repository = await createMerged(context);
  repository.git("switch", "--quiet", "develop");
  assertRefused(repository, "tag", /Switch to main/);
});

test("tagging refuses when main is ahead of or behind GitHub", async (context) => {
  const repository = await createMerged(context);
  await assertRefusesUnsynced(repository, "tag", "main");
});

test("tagging refuses an existing tag and says that no new release was merged", async (context) => {
  const repository = await createMerged(context);
  assert.equal(repository.run("tag").status, 0);
  assertRefused(repository, "tag", /v0\.1\.0.*No new release was merged/);
});

test("tagging refuses before any release was merged", async (context) => {
  const repository = await createUnreleased(context);
  repository.git("switch", "--quiet", "main");
  assertRefused(repository, "tag", /No new release was merged/);
});
