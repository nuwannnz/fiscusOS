import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { findAccessibilityProblems } from "../test/helpers/find-accessibility-problems.js";
import { Button } from "./button.js";
import { Card } from "./card.js";
import { Dialog } from "./dialog.js";
import { FilterBar } from "./filter-bar.js";
import { InitialsTile } from "./initials-tile.js";
import { MoneyBar } from "./money-bar.js";
import { Notice } from "./notice.js";
import { ProgressBar } from "./progress-bar.js";
import { SideMenu } from "./side-menu.js";
import { ThemeButton } from "./theme-button.js";
import { TopBar } from "./top-bar.js";

afterEach(() => {
  delete document.documentElement.dataset["theme"];
});

test("a filter always keeps one option on", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <FilterBar
      label="Filter by status"
      options={[
        { id: "all", label: "All", count: 16 },
        { id: "open", label: "Open", count: 3 },
      ]}
      value="all"
      onChange={onChange}
    />,
  );
  await user.click(screen.getByRole("radio", { name: "All 16" }));
  expect(onChange).not.toHaveBeenCalled();
  await user.click(screen.getByRole("radio", { name: "Open 3" }));
  expect(onChange).toHaveBeenCalledWith("open");
});

test("a dialog takes focus, closes with Escape and gives focus back", async () => {
  const user = userEvent.setup();
  render(
    <Dialog
      title="Reverse this entry?"
      trigger={<Button>Reverse entry</Button>}
      actions={(close) => <Button onPress={close}>Keep it</Button>}
    >
      A new entry will cancel it out.
    </Dialog>,
  );
  await user.click(screen.getByRole("button", { name: "Reverse entry" }));
  const dialog = screen.getByRole("dialog", { name: "Reverse this entry?" });
  expect(dialog.contains(document.activeElement)).toBe(true);
  expect(await findAccessibilityProblems(document.body)).toEqual([]);
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  await vi.waitFor(() =>
    expect(document.activeElement?.textContent).toBe("Reverse entry"),
  );
});

test("a folded menu keeps its names and marks the current page", async () => {
  const user = userEvent.setup();
  const onFoldChange = vi.fn();
  render(
    <SideMenu
      items={[
        { id: "home", label: "Home", icon: "home", href: "/" },
        { id: "sales", label: "Sales", icon: "sales", href: "/sales" },
      ]}
      current="sales"
      isFolded
      onFoldChange={onFoldChange}
    />,
  );
  expect(
    screen.getByRole("link", { name: "Sales" }).getAttribute("aria-current"),
  ).toBe("page");
  await user.click(screen.getByRole("button", { name: "Open the menu" }));
  expect(onFoldChange).toHaveBeenCalledWith(false);
});

test("the theme button switches the page and reports the choice", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<ThemeButton onChange={onChange} />);
  await user.click(screen.getByRole("button", { name: "Use the dark theme" }));
  expect(document.documentElement.dataset["theme"]).toBe("dark");
  await user.click(screen.getByRole("button", { name: "Use the light theme" }));
  expect(document.documentElement.dataset["theme"]).toBe("light");
  expect(onChange.mock.calls).toEqual([["dark"], ["light"]]);
});

test("initials use the first two words that have letters or numbers", () => {
  const { container } = render(<InitialsTile name="Alder & Finch Ltd" />);
  expect(container.textContent).toBe("AF");
});

test("bars describe themselves in words", async () => {
  const { container } = render(
    <main>
      <TopBar
        title="Sales"
        tabs={[]}
        current=""
        businessName="Harbour Studio"
      />
      <Card title="Customers owe you">
        <MoneyBar
          parts={[
            { label: "Overdue", amount: "1,150.00", share: 1, kind: "overdue" },
            { label: "Due later", amount: "0.00", share: 0, kind: "later" },
          ]}
        />
        <ProgressBar title="6 lines left" note="5 of 11" value={5} total={11} />
      </Card>
      <Notice tone="negative" title="Debits are 90.00 more than credits">
        Check the last line.
      </Notice>
    </main>,
  );
  expect(screen.getByRole("img").getAttribute("aria-label")).toBe(
    "1,150.00 Overdue",
  );
  const progress = screen.getByRole("progressbar", { name: "6 lines left" });
  expect(progress.getAttribute("aria-valuetext")).toBe("5 of 11");
  expect(await findAccessibilityProblems(container)).toEqual([]);
});
