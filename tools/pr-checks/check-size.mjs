import { MAX_CHANGED_LINES } from "./constants/pr-checks.mjs";
import { countChangedLines } from "./helpers/count-changed-lines.mjs";

const [base, head] = process.argv.slice(2);
const count = countChangedLines(base, head);

console.log(
  count > MAX_CHANGED_LINES
    ? `::warning title=Large PR::This PR changes ${count} lines. Aim for ${MAX_CHANGED_LINES} at most.`
    : `Changed lines: ${count}`,
);
