import { readFile } from "node:fs/promises";

export const readPostgresImage = async (): Promise<string> => {
  const composeFile = new URL("../../../../../compose.yaml", import.meta.url);
  const compose = await readFile(composeFile, "utf8");
  const image = compose.match(/^\s*image:\s*(postgres:\S+)/m)?.[1];
  if (!image) throw new Error("compose.yaml has no postgres image.");
  return image;
};
