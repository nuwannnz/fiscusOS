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

const release = async (repository, version) => {
  runSuccessfully(repository, "prepare");
  repository.mergeRelease(`release/v${version}`);
  return runSuccessfully(repository, "tag");
};

const commitToDevelop = async (repository, ...messages) => {
  repository.git("switch", "--quiet", "develop");
  for (const message of messages) {
    await repository.commit(message);
  }
  repository.push();
};

const readNewestSection = async (repository) =>
  (await repository.read("CHANGELOG.md")).split(/^## /m)[1];

test("a full release puts the tag on main and not on develop", async (context) => {
  const repository = await createWithCommits(context, "feat: add sign-in");

  const output = await release(repository, "0.1.0");

  const tagged = repository.git("rev-parse", "v0.1.0^{commit}");
  assert.equal(tagged, repository.git("rev-parse", "main"));
  assert.ok(
    !repository.git("rev-list", "develop").split("\n").includes(tagged),
  );
  assert.equal(repository.git("cat-file", "-t", "v0.1.0"), "tag");
  assert.match(output, /git push origin v0\.1\.0/);
});

test("a second release finds the previous tag and lists only newer changes", async (context) => {
  const repository = await createWithCommits(context, "feat: add sign-in");
  await release(repository, "0.1.0");

  await commitToDevelop(repository, "fix: reject empty port");
  await release(repository, "0.1.1");

  await assertVersion(repository, "0.1.1");
  const fixes = await readNewestSection(repository);
  assert.match(fixes, /^0\.1\.1/);
  assert.match(fixes, /reject empty port/);
  assert.doesNotMatch(fixes, /add sign-in/);

  await commitToDevelop(repository, "feat: add sign-out");
  await release(repository, "0.2.0");

  await assertVersion(repository, "0.2.0");
  const features = await readNewestSection(repository);
  assert.match(features, /^0\.2\.0/);
  assert.match(features, /add sign-out/);
  assert.doesNotMatch(features, /add sign-in|reject empty port/);
});

test("a breaking refactor appears in the changelog", async (context) => {
  const repository = await createWithCommits(context, "feat: add sign-in");
  await release(repository, "0.1.0");
  await commitToDevelop(
    repository,
    "refactor!: rename the ledger",
    "chore: tidy the notes",
  );

  runSuccessfully(repository, "prepare");

  await assertVersion(repository, "0.2.0");
  const section = await readNewestSection(repository);
  assert.match(section, /Breaking Changes/);
  assert.match(section, /rename the ledger/);
  assert.doesNotMatch(section, /tidy the notes/);
});

test("no command pushes", async (context) => {
  const repository = await createWithCommits(context, "feat: add sign-in");
  const assertNoPush = (script) => {
    const before = repository.originGit("for-each-ref");
    runSuccessfully(repository, script);
    assert.equal(repository.originGit("for-each-ref"), before, script);
  };

  assertNoPush("preview");
  assertNoPush("prepare");
  repository.mergeRelease("release/v0.1.0");
  assertNoPush("tag");
});
