import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { RouterProvider } from "react-aria-components";
import { expect, test, vi } from "vitest";
import { findAccessibilityProblems } from "../test/helpers/find-accessibility-problems.js";
import { Button } from "./button.js";
import { Menu } from "./menu.js";

const renderMenu = (trigger = <Button>Actions</Button>) => {
  const [navigate, onDuplicate, onSend, onReverse] = [
    vi.fn(),
    vi.fn(),
    vi.fn(),
    vi.fn(),
  ];
  render(
    <RouterProvider navigate={navigate}>
      <Menu
        trigger={trigger}
        items={[
          { id: "duplicate", label: "Duplicate", onSelect: onDuplicate },
          { id: "send", label: "Send", onSelect: onSend, isDisabled: true },
          { id: "history", label: "See history", href: "/history" },
          {
            id: "reverse",
            label: "Reverse",
            onSelect: onReverse,
            isDanger: true,
          },
        ]}
      />
    </RouterProvider>,
  );
  return { user: userEvent.setup(), navigate, onDuplicate, onSend, onReverse };
};

test("opens and runs an action by keyboard, then gives focus back", async () => {
  const { user, onReverse, onSend } = renderMenu();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("menu", { name: "Actions" })).toBeTruthy();
  expect(await findAccessibilityProblems(document.body)).toEqual([]);
  await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(onReverse).toHaveBeenCalledOnce();
  expect(onSend).not.toHaveBeenCalled();
  expect(screen.queryByRole("menu")).toBeNull();
  await vi.waitFor(() =>
    expect(document.activeElement?.textContent).toBe("Actions"),
  );
});

test("Escape closes it without running anything", async () => {
  const { user, onDuplicate } = renderMenu();
  await user.tab();
  await user.keyboard("{ArrowDown}{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(onDuplicate).not.toHaveBeenCalled();
});

test("an item with an address opens it", async () => {
  const { user, navigate } = renderMenu();
  await user.click(screen.getByRole("button", { name: "Actions" }));
  await user.click(screen.getByRole("menuitem", { name: "See history" }));
  expect(navigate).toHaveBeenCalledWith("/history", undefined);
});

test("a disabled item says so and does nothing", async () => {
  const { user, onSend } = renderMenu();
  await user.click(screen.getByRole("button", { name: "Actions" }));
  const item = screen.getByRole("menuitem", { name: "Send" });
  expect(item.getAttribute("aria-disabled")).toBe("true");
  await user.click(item);
  expect(onSend).not.toHaveBeenCalled();
});

test("an icon button can open it", async () => {
  const { user } = renderMenu(<Button icon="more" label="More actions" />);
  const button = screen.getByRole("button", { name: "More actions" });
  await user.tab();
  expect(button.getAttribute("aria-haspopup")).toBe("true");
  await user.keyboard("{Enter}");
  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("menu", { name: "More actions" })).toBeTruthy();
});
