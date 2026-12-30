import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import {
  DEPENDENCY_CONSTRAINTS,
  PROJECT_FILES,
  RESTRICTED_IMPORT_SYNTAX,
} from "./tools/lint-rules/constants/boundaries.mjs";
import {
  RAW_VALUE_FILES,
  VALUE_OBJECT_FILES,
} from "./tools/lint-rules/constants/raw-values.mjs";
import constantsInFolder from "./tools/lint-rules/constants-in-folder.mjs";
import moduleLayers from "./tools/lint-rules/module-layers.mjs";
import noRawValues from "./tools/lint-rules/no-raw-values.mjs";
import noSingleLetterNames from "./tools/lint-rules/no-single-letter-names.mjs";
import projectBoundaries from "./tools/lint-rules/project-boundaries.mjs";

export default defineConfig(
  globalIgnores(["**/dist/**", ".nx/**"]),
  tseslint.configs.recommended,
  {
    plugins: {
      "fiscus-os": {
        rules: {
          "constants-in-folder": constantsInFolder,
          "module-layers": moduleLayers,
          "no-raw-values": noRawValues,
          "no-single-letter-names": noSingleLetterNames,
          "project-boundaries": projectBoundaries,
        },
      },
    },
    rules: { "fiscus-os/no-single-letter-names": "error" },
  },
  {
    files: PROJECT_FILES,
    rules: {
      "fiscus-os/module-layers": "error",
      "fiscus-os/project-boundaries": [
        "error",
        { depConstraints: DEPENDENCY_CONSTRAINTS },
      ],
      "no-restricted-syntax": ["error", ...RESTRICTED_IMPORT_SYNTAX],
    },
  },
  {
    files: RAW_VALUE_FILES,
    ignores: VALUE_OBJECT_FILES,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: { "fiscus-os/no-raw-values": "error" },
  },
  {
    ignores: [
      "**/constants/**",
      "**/*.config.{js,mjs,cjs,ts,mts}",
      ".claude/workflows/**",
    ],
    rules: { "fiscus-os/constants-in-folder": "error" },
  },
);
