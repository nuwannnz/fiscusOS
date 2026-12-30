import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import {
  PROJECT_FILES,
  RESTRICTED_IMPORT_SYNTAX,
} from "./tools/lint-rules/constants/boundaries.mjs";
import constantsInFolder from "./tools/lint-rules/constants-in-folder.mjs";
import moduleLayers from "./tools/lint-rules/module-layers.mjs";
import noSingleLetterNames from "./tools/lint-rules/no-single-letter-names.mjs";

export default defineConfig(
  globalIgnores(["**/dist/**", ".nx/**"]),
  tseslint.configs.recommended,
  {
    plugins: {
      "fiscus-os": {
        rules: {
          "constants-in-folder": constantsInFolder,
          "module-layers": moduleLayers,
          "no-single-letter-names": noSingleLetterNames,
        },
      },
    },
    rules: { "fiscus-os/no-single-letter-names": "error" },
  },
  {
    files: PROJECT_FILES,
    rules: {
      "fiscus-os/module-layers": "error",
      "no-restricted-syntax": ["error", ...RESTRICTED_IMPORT_SYNTAX],
    },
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
