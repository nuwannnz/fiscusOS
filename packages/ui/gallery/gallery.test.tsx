import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import * as ui from "../src/index.js";
import { findAccessibilityProblems } from "../src/test/helpers/find-accessibility-problems.js";
import { NOT_SHOWN } from "./constants/not-shown.js";
import { STATE_CARDS } from "./constants/state-cards.js";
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

test("shows a card for the states of each component, and is accessible", async () => {
  const { container } = render(<Gallery />);
  const titles = screen
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
  expect(titles).toEqual(expect.arrayContaining(STATE_CARDS));
  expect(await findAccessibilityProblems(container)).toEqual([]);
});
