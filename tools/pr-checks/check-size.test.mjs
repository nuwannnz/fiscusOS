import assert from "node:assert/strict";
import { appendFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { ROOT } from "./constants/pr-checks.mjs";
import { createRepository } from "./helpers/create-repository.mjs";

const script = join(ROOT, "tools/pr-checks/check-size.mjs");
const lines = (count, text = "line") => `${text}\n`.repeat(count);

const measure = async (context, change, seed = {}) => {
  const repository = await createRepository(context);
  for (const [file, content] of Object.entries(seed)) {
    await repository.write(file, content);
  }
  const base = repository.commit();
  await change(repository);
  const result = repository.run(script, [base, repository.commit()]);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
};

test("1000 changed lines give no warning", async (context) => {
  const output = await measure(context, ({ write }) =>
    write("app.txt", lines(1000)),
  );
  assert.doesNotMatch(output, /::warning/);
  assert.match(output, /^Changed lines: 1000$/m);
});

test("1001 changed lines, added plus deleted, give a warning with the count and still pass", async (context) => {
  const output = await measure(
    context,
    ({ write }) => write("app.txt", lines(501, "new")),
    { "app.txt": lines(500, "old") },
  );
  assert.match(
    output,
    /^::warning title=Large PR::This PR changes 1001 lines\./,
  );
});

test("a lockfile change is not counted", async (context) => {
  const output = await measure(context, async ({ write }) => {
    await write("pnpm-lock.yaml", lines(300));
    await write("nested/folder/pnpm-lock.yaml", lines(300));
  });
  assert.match(output, /^Changed lines: 0$/m);
});

test("files marked linguist-generated are not counted", async (context) => {
  const output = await measure(context, async ({ path, write }) => {
    await appendFile(
      join(path, ".gitattributes"),
      "*.generated.ts linguist-generated=true\n",
    );
    await write("src/a file.generated.ts", lines(300));
  });
  assert.match(output, /^Changed lines: 1$/m);
});

test("binary files and renames without changes count as zero", async (context) => {
  const output = await measure(
    context,
    async ({ git, write }) => {
      git("mv", "large.txt", "moved.txt");
      await write("image.bin", Buffer.alloc(1000));
    },
    { "large.txt": lines(300) },
  );
  assert.match(output, /^Changed lines: 0$/m);
});

test("changes made on the base branch after the PR started are not counted", async (context) => {
  const repository = await createRepository(context);
  repository.commit();
  repository.git("switch", "--quiet", "--create", "feature");
  await repository.write("feature.txt", lines(5));
  const head = repository.commit();
  repository.git("switch", "--quiet", "main");
  await repository.write("base.txt", lines(300));
  const base = repository.commit();
  const result = repository.run(script, [base, head]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^Changed lines: 5$/m);
});
