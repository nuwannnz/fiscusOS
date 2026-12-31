import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { RouterProvider } from "react-aria-components";
import { expect, test, vi } from "vitest";
import { TextLink } from "./text-link.js";

test("a link opens through the app's router with Enter", async () => {
  const user = userEvent.setup();
  const navigate = vi.fn();
  render(
    <RouterProvider navigate={navigate}>
      <TextLink href="/forgotten">Forgotten your password?</TextLink>
    </RouterProvider>,
  );
  await user.tab();
  expect(document.activeElement).toBe(
    screen.getByRole("link", { name: "Forgotten your password?" }),
  );
  await user.keyboard("{Enter}");
  expect(navigate).toHaveBeenCalledWith("/forgotten", undefined);
});
