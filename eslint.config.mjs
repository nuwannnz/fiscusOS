import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import constantsInFolder from "./tools/lint-rules/constants-in-folder.mjs";
import noSingleLetterNames from "./tools/lint-rules/no-single-letter-names.mjs";

export default defineConfig(
  globalIgnores(["**/dist/**", ".nx/**"]),
  tseslint.configs.recommended,
  {
    plugins: {
      "fiscus-os": {
        rules: {
          "constants-in-folder": constantsInFolder,
          "no-single-letter-names": noSingleLetterNames,
        },
      },
    },
    rules: { "fiscus-os/no-single-letter-names": "error" },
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
