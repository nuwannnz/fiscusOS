import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { INVOICES } from "../test/constants/invoices.js";
import { findAccessibilityProblems } from "../test/helpers/find-accessibility-problems.js";
import { DataTable, type DataTableProps } from "./data-table.js";

type Invoice = (typeof INVOICES)[number];

const InvoiceTable = (props: Partial<DataTableProps<Invoice>>) => {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  return (
    <DataTable
      label="Invoices"
      columns={[
        { id: "number", title: "Number", render: ({ id }) => id },
        {
          id: "customer",
          title: "Customer",
          isSortable: true,
          render: ({ customer }) => customer,
        },
        {
          id: "owed",
          title: "Still owed",
          align: "end",
          render: ({ owed }) => owed,
        },
      ]}
      rows={INVOICES}
      rowName={({ id }) => `Invoice ${id}`}
      totals={[{ number: "Total", owed: "4,430.00" }]}
      emptyMessage="No invoices yet"
      selectedIds={selected}
      onSelectionChange={setSelected}
      {...props}
    />
  );
};

const focusedText = () => document.activeElement?.textContent;

test("arrow keys move by row and by cell", async () => {
  const user = userEvent.setup();
  render(<InvoiceTable />);
  await user.tab();
  await user.keyboard("{ArrowDown}");
  expect(focusedText()).toContain("Orrin Foods");
  await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
  expect(focusedText()).toBe("Orrin Foods");
  await user.keyboard("{ArrowDown}");
  expect(focusedText()).toBe("Kestrel Cycles");
});

test("selecting all gives the id of every row", async () => {
  const user = userEvent.setup();
  const onSelectionChange = vi.fn();
  render(<InvoiceTable onSelectionChange={onSelectionChange} />);
  const [all, first] = screen.getAllByRole("checkbox");
  if (!all || !first) throw new Error("Missing checkboxes");
  await user.click(all);
  expect(onSelectionChange).toHaveBeenLastCalledWith(
    new Set(["1042", "1041", "1040"]),
  );
  await user.click(first);
  expect(onSelectionChange).toHaveBeenLastCalledWith(new Set(["1042"]));
});

test("a sortable column asks for the next order", async () => {
  const user = userEvent.setup();
  const onSortChange = vi.fn();
  render(
    <InvoiceTable
      sort={{ columnId: "customer", direction: "ascending" }}
      onSortChange={onSortChange}
    />,
  );
  const heading = screen.getByRole("columnheader", { name: /Customer/ });
  expect(heading.getAttribute("aria-sort")).toBe("ascending");
  await user.click(heading);
  expect(onSortChange).toHaveBeenCalledWith({
    columnId: "customer",
    direction: "descending",
  });
});

test("Enter opens the row", async () => {
  const user = userEvent.setup();
  const onOpenRow = vi.fn();
  render(<InvoiceTable onOpenRow={onOpenRow} />);
  await user.tab();
  await user.keyboard("{ArrowDown}{Enter}");
  expect(onOpenRow).toHaveBeenCalledWith("1041");
});

test("shows totals, and a message instead of rows when empty", () => {
  const { rerender } = render(<InvoiceTable />);
  expect(screen.getByText("4,430.00")).toBeTruthy();
  rerender(<InvoiceTable rows={[]} totals={[]} />);
  expect(screen.getByText("No invoices yet")).toBeTruthy();
});

test("is accessible", async () => {
  const { container } = render(<InvoiceTable />);
  expect(await findAccessibilityProblems(container)).toEqual([]);
});
