import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { ACCOUNTS } from "../test/constants/accounts.js";
import { findAccessibilityProblems } from "../test/helpers/find-accessibility-problems.js";
import {
  EntryTable,
  type EntryLine,
  type EntryTableProps,
} from "./entry-table.js";

const blankLine = (id: string): EntryLine => ({
  id,
  values: { account: "", debit: "", credit: "" },
});

const Journal = (props: Partial<EntryTableProps>) => {
  const [lines, setLines] = useState([blankLine("first"), blankLine("second")]);
  return (
    <EntryTable
      label="Journal lines"
      columns={[
        { id: "account", title: "Account", kind: "choice", options: ACCOUNTS },
        { id: "debit", title: "Debit", kind: "amount" },
        { id: "credit", title: "Credit", kind: "amount" },
      ]}
      lines={lines}
      totals={{ account: "Total", debit: "0.00", credit: "0.00" }}
      onChange={(lineId, columnId, value) =>
        setLines((current) =>
          current.map((line) =>
            line.id === lineId
              ? { ...line, values: { ...line.values, [columnId]: value } }
              : line,
          ),
        )
      }
      onAddLine={() =>
        setLines((current) => [...current, blankLine(`line-${current.length}`)])
      }
      onRemoveLine={(lineId) =>
        setLines((current) => current.filter((line) => line.id !== lineId))
      }
      {...props}
    />
  );
};

const focusedName = () => document.activeElement?.getAttribute("aria-label");

test("Up and Down move within a column", async () => {
  const user = userEvent.setup();
  render(<Journal />);
  await user.click(screen.getByRole("textbox", { name: "Debit, line 1" }));
  await user.keyboard("{ArrowDown}");
  expect(focusedName()).toBe("Debit, line 2");
  await user.keyboard("{ArrowUp}");
  expect(focusedName()).toBe("Debit, line 1");
});

test("Enter in the last column goes to the next line, adding one at the end", async () => {
  const user = userEvent.setup();
  render(<Journal />);
  await user.click(screen.getByRole("textbox", { name: "Credit, line 1" }));
  await user.keyboard("{Enter}");
  expect(focusedName()).toBe("Account, line 2");
  await user.click(screen.getByRole("textbox", { name: "Credit, line 2" }));
  await user.keyboard("{Enter}");
  expect(focusedName()).toBe("Account, line 3");
});

test("a full line can be entered without a mouse", async () => {
  const user = userEvent.setup();
  render(<Journal />);
  await user.click(screen.getByRole("combobox", { name: "Account, line 1" }));
  await user.keyboard("contr{ArrowDown}{Enter}{Tab}1800");
  expect(
    screen.getByRole<HTMLInputElement>("combobox", { name: "Account, line 1" })
      .value,
  ).toBe("6200 Contractors");
  expect(
    screen.getByRole<HTMLInputElement>("textbox", { name: "Debit, line 1" })
      .value,
  ).toBe("1800");
});

test("removing a line keeps focus in the table", async () => {
  const user = userEvent.setup();
  render(<Journal />);
  await user.click(screen.getByRole("button", { name: "Remove line 2" }));
  expect(
    screen.queryByRole("combobox", { name: "Account, line 2" }),
  ).toBeNull();
  expect(focusedName()).toBe("Account, line 1");
});

test("a read-only table cannot be changed", () => {
  render(<Journal isReadOnly />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(
    screen.getByRole<HTMLInputElement>("textbox", { name: "Debit, line 1" })
      .readOnly,
  ).toBe(true);
});

test("a cell error is read out with its cell", async () => {
  const { container } = render(
    <Journal
      lines={[{ ...blankLine("first"), errors: { debit: "Enter an amount." } }]}
      onChange={vi.fn()}
    />,
  );
  const cell = screen.getByRole("textbox", { name: "Debit, line 1" });
  const message = document.getElementById(
    cell.getAttribute("aria-describedby") ?? "",
  );
  expect(message?.textContent).toBe("Enter an amount.");
  expect(await findAccessibilityProblems(container)).toEqual([]);
});
