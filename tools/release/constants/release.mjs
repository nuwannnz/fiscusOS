import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
export const FIRST_VERSION = "0.1.0";
export const UNRELEASED_VERSION = "0.0.0";
export const DEVELOP = "develop";
export const MAIN = "main";
export const TAG_PATTERN = /^v\d+\.\d+\.\d+$/;
// Both patterns match how Nx reads commits.
export const COMMIT_HEADER =
  /^(?<type>[^\s():!]+)(?:\s*\(.+\))?(?<breaking>!)?: .+$/u;
export const BREAKING_FOOTER = /BREAKING[ -]CHANGE:/;
// The root and the folders in `pnpm-workspace.yaml`.
export const MANIFEST_PATTERN =
  /^((apps|packages|packages\/modules)\/[^/]+\/)?package\.json$/;
