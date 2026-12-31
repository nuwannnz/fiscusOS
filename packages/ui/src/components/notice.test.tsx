import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Notice } from "./notice.js";

test("waits its turn to be read out, unless it is urgent", () => {
  const { rerender } = render(<Notice title="Saved">All done.</Notice>);
  expect(screen.getByRole("status").textContent).toContain("Saved");
  rerender(
    <Notice title="Not saved" tone="negative" isUrgent>
      Check your connection and try again.
    </Notice>,
  );
  expect(screen.getByRole("alert").textContent).toContain("Not saved");
  expect(screen.queryByRole("status")).toBeNull();
});
