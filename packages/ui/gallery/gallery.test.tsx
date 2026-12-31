import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import * as ui from "../src/index.js";
import { findAccessibilityProblems } from "../src/test/helpers/find-accessibility-problems.js";
import { NOT_SHOWN } from "./constants/not-shown.js";
import { Gallery } from "./gallery.js";

const sources = Object.values(
  import.meta.glob<string>(["./gallery.tsx", "./sections/*.tsx"], {
    query: "?raw",
    import: "default",
    eager: true,
  }),
).join("\n");

test("every component in the package is in the gallery", () => {
  const missing = Object.keys(ui).filter(
    (name) =>
      !NOT_SHOWN.includes(name) && !new RegExp(`<${name}\\b`).test(sources),
  );
  expect(missing).toEqual([]);
});

test.each([
  "Buttons",
  "Text field states",
  "Choice field states",
  "Checkbox states",
  "Menu",
  "Notices",
  "Statuses and tiles",
  "Icons",
  "Table states",
  "Entry table states",
])("shows a card for %s", (title) => {
  render(<Gallery />);
  expect(screen.getByRole("region", { name: title })).toBeTruthy();
});

test("is accessible", async () => {
  const { container } = render(<Gallery />);
  expect(await findAccessibilityProblems(container)).toEqual([]);
});
