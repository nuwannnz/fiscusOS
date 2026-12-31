export const SCOPE = "@fiscus-os/";

export const PACKAGE_KINDS = ["core", "logger", "contracts", "db", "ui"];

export const APP_KINDS = ["api", "web", "e2e"];

export const MODULE_KIND = "module";

// Deny by default: the story that creates a project widens its row.
export const ALLOWED_BY_KIND = {
  core: [],
  logger: [],
  contracts: [],
  db: [],
  ui: [],
  api: ["db", "contracts", "logger", "module"],
  e2e: [],
  web: ["core", "contracts", "ui"],
  module: ["core", "db", "logger", "contracts", "module"],
};

export const ENTRY_POINT = "entry point";

export const UNLAYERED = "unlayered file";

export const LAYERS = ["domain", "application", "infrastructure", "http"];

// The API puts each module together, so only it reaches these two layers.
export const COMPOSED_LAYERS = ["http", "infrastructure"];

export const ALLOWED_BY_LAYER = {
  domain: { layers: ["domain"], workspace: ["core"] },
  application: {
    layers: ["application", "domain"],
    workspace: ["core", "module"],
  },
  infrastructure: {
    layers: ["infrastructure", "domain", "application"],
    workspace: ["core", "db", "logger"],
  },
  http: {
    layers: ["http", "application"],
    workspace: ["contracts", "logger"],
  },
  [ENTRY_POINT]: { layers: ["application"], workspace: [] },
  [UNLAYERED]: { layers: [], workspace: [] },
};

export const DOMAIN_BANNED_PACKAGES = /^(@nestjs\/|(drizzle-[^/]*|zod)(\/|$))/;

export const PROJECT_FILES = [
  "{apps,packages}/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}",
];

export const RESTRICTED_IMPORT_SYNTAX = [
  {
    selector: "TSImportType",
    message: "Use an import type declaration so boundaries are checked.",
  },
  {
    selector: "ImportExpression[source.type!='Literal']",
    message: "Import a literal path so boundaries are checked.",
  },
];

export const DEPENDENCY_CONSTRAINTS = Object.entries(ALLOWED_BY_KIND).map(
  ([kind, allowed]) => ({
    sourceTag: `type:${kind}`,
    onlyDependOnLibsWithTags: allowed.map((target) => `type:${target}`),
  }),
);

export const RUNTIME_DEPENDENCY_FIELDS = [
  "dependencies",
  "peerDependencies",
  "optionalDependencies",
];
