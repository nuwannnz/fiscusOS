import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { findAccessibilityProblems } from "../test/helpers/find-accessibility-problems.js";
import { Button, ButtonLink } from "./button.js";

test("runs its action by mouse and by keyboard", async () => {
  const user = userEvent.setup();
  const onPress = vi.fn();
  render(<Button onPress={onPress}>Record a payment</Button>);
  await user.click(screen.getByRole("button", { name: "Record a payment" }));
  await user.keyboard("{Enter}");
  expect(onPress).toHaveBeenCalledTimes(2);
});

test("submits a form that it is outside of", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
  render(
    <>
      <form
        id="payment"
        ref={(form) => form?.addEventListener("submit", onSubmit)}
      />
      <Button type="submit" form="payment">
        Save
      </Button>
    </>,
  );
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(onSubmit).toHaveBeenCalledOnce();
});

test("does nothing while disabled or saving", async () => {
  const user = userEvent.setup();
  const onPress = vi.fn();
  render(
    <>
      <Button isDisabled onPress={onPress}>
        Post journal
      </Button>
      <Button isPending onPress={onPress}>
        Save
      </Button>
    </>,
  );
  for (const button of screen.getAllByRole("button")) await user.click(button);
  expect(onPress).not.toHaveBeenCalled();
});

test("names an icon button and shows the name on focus", async () => {
  const user = userEvent.setup();
  render(<Button icon="search" label="Search" />);
  await user.tab();
  expect(screen.getByRole("button", { name: "Search" })).toBe(
    document.activeElement,
  );
  expect(screen.getByRole("tooltip").textContent).toBe("Search");
});

test("links to a page when it has an address", async () => {
  const { container } = render(
    <ButtonLink href="/invoices/new" variant="primary">
      New invoice
    </ButtonLink>,
  );
  const link = screen.getByRole("link", { name: "New invoice" });
  expect(link.getAttribute("href")).toBe("/invoices/new");
  expect(await findAccessibilityProblems(container)).toEqual([]);
});
