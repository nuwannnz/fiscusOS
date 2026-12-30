import { readFileSync } from "node:fs";

export const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
