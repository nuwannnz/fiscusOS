import { readFile, writeFile } from "node:fs/promises";
import { ReleaseClient } from "nx/release";

// Nx leaves hidden types out, even when a commit of that type is breaking.
const showTypes = (types) => ({
  conventionalCommits: {
    types: Object.fromEntries(
      types.map((type) => [type, { changelog: { hidden: false } }]),
    ),
  },
});

const writeRootVersion = async (version) => {
  const manifest = JSON.parse(await readFile("package.json", "utf8"));
  manifest.version = version;
  await writeFile("package.json", `${JSON.stringify(manifest, null, 2)}\n`);
};

export const writeRelease = async (
  { previousTag, version, breakingTypes },
  { dryRun },
) => {
  const client = new ReleaseClient(showTypes(breakingTypes));
  await client.releaseVersion({ specifier: version, dryRun });
  await client.releaseChangelog({
    version,
    dryRun,
    ...(previousTag ? { from: previousTag } : { firstRelease: true }),
  });
  if (!dryRun) {
    // The root is not an Nx project, so Nx leaves its version alone.
    await writeRootVersion(version);
  }
};
