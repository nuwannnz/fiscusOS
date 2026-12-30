import assert from "node:assert/strict";
import { test } from "node:test";
import { runCheck } from "./helpers/run-check.mjs";

const check = (context, readme, agents = "") =>
  runCheck(context, "check-links.mjs", {
    "README.md": readme,
    "AGENTS.md": agents,
    "docs/guide.md": "",
  });
const broken = (file, ...targets) =>
  targets.map((target) => `${file}: ${target} does not exist.\n`).join("");

test("accepts links to files and folders that exist", async (context) => {
  const result = await check(context, "[a](docs/guide.md) [b](docs/)");
  assert.equal(result.status, 0, result.stderr);
});

test("rejects broken links in the README and AGENTS.md, and names each one", async (context) => {
  const result = await check(context, "[a](one.md) [b](two.md)", "[c](no.md)");
  assert.equal(result.status, 1);
  assert.equal(
    result.stderr,
    broken("README.md", "one.md", "two.md") + broken("AGENTS.md", "no.md"),
  );
});

test("checks images, titles and reference links", async (context) => {
  const result = await check(
    context,
    "![a](image.png) [b](titled.md \"A title\")\n\n[c]: reference.md 'Title'",
  );
  assert.equal(
    result.stderr,
    broken("README.md", "image.png", "titled.md", "reference.md"),
  );
});

test("ignores web addresses and headings, and drops the heading from a file link", async (context) => {
  const result = await check(
    context,
    "[a](https://example.com) [b](mailto:a@example.com) [c](//example.com) [d](#top) [e](docs/guide.md#part)",
  );
  assert.equal(result.status, 0, result.stderr);
});
