import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./app.js";

afterEach(cleanup);

describe("App", () => {
  it("renders the heading and the message", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { level: 1, name: "fiscusOS" }),
    ).toBeDefined();
    expect(screen.getByText("This app is being built.")).toBeDefined();
  });

  it("has one main landmark and one top-level heading", () => {
    render(<App />);

    const mains = screen.getAllByRole("main");
    const headings = screen.getAllByRole("heading", { level: 1 });

    expect(mains).toHaveLength(1);
    expect(headings).toHaveLength(1);
    expect(within(mains[0]!).getByRole("heading", { level: 1 })).toBe(
      headings[0],
    );
  });
});
