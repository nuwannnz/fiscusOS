import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { createReleaseRepository } from "./helpers/create-release-repository.mjs";

const runSuccessfully = (repository, script) => {
  const result = repository.run(script);
  const output = result.stdout + result.stderr;
  assert.equal(result.status, 0, output);
  return output;
};

const createWithCommits = async (context, ...messages) => {
  const repository = await createReleaseRepository(context);
  for (const message of messages) {
    await repository.commit(message);
  }
  repository.push();
  return repository;
};

const assertVersion = async (repository, version) => {
  const versions = await repository.readVersions();
  assert.ok(Object.keys(versions).length > 1);
  assert.deepEqual(
    versions,
    Object.fromEntries(Object.keys(versions).map((file) => [file, version])),
  );
};

const snapshot = async (repository) => {
  const files = repository.git("ls-files").split("\n");
  return {
    head: repository.git("rev-parse", "HEAD"),
    branch: repository.git("branch", "--show-current"),
    refs: repository.git("for-each-ref"),
    status: repository.git("status", "--porcelain"),
    contents: await Promise.all(files.map((file) => repository.read(file))),
  };
};

test("the first release gives 0.1.0 in every package and the changelog", async (context) => {
  const repository = await createWithCommits(context, "feat: add sign-in");
  const before = repository.git("rev-parse", "HEAD");

  runSuccessfully(repository, "prepare");

  await assertVersion(repository, "0.1.0");
  const changelog = await repository.read("CHANGELOG.md");
  assert.match(changelog, /## 0\.1\.0/);
  assert.match(changelog, /add sign-in/);
  assert.equal(repository.git("branch", "--show-current"), "release/v0.1.0");
  assert.equal(repository.git("rev-parse", "HEAD~1"), before);
  assert.equal(
    repository.git("log", "-1", "--format=%s"),
    "chore(release): prepare v0.1.0",
  );
  assert.equal(repository.git("status", "--porcelain"), "");
  assert.equal(repository.git("tag"), "");
});

test("the preview shows the version and changelog and changes nothing", async (context) => {
  const repository = await createWithCommits(context, "feat: add sign-in");
  const before = await snapshot(repository);

  const output = runSuccessfully(repository, "preview");

  assert.match(output, /0\.1\.0/);
  assert.match(output, /add sign-in/);
  assert.deepEqual(await snapshot(repository), before);
  assert.equal(existsSync(join(repository.path, "CHANGELOG.md")), false);
});
