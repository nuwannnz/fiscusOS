import { useState } from "react";
import {
  Button,
  Card,
  DataTable,
  FilterBar,
  InitialsTile,
  StatusChip,
  TextLink,
  type DataTableSort,
} from "../../src/index.js";
import { INVOICE_FILTERS, INVOICES } from "../constants/samples.js";

export const TablesSection = () => {
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [isComfortable, setComfortable] = useState(false);
  const [sort, setSort] = useState<DataTableSort>({
    columnId: "customer",
    direction: "ascending",
  });
  const order = sort.direction === "ascending" ? 1 : -1;
  const rows = INVOICES.filter(
    ({ status }) =>
      filter === "all" || (status === "Paid") === (filter === "paid"),
  ).sort((left, right) => order * left.customer.localeCompare(right.customer));

  return (
    <Card
      title="Invoices"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <FilterBar
            label="Filter by status"
            options={INVOICE_FILTERS}
            value={filter}
            onChange={setFilter}
          />
          <Button onPress={() => setComfortable(!isComfortable)}>
            {isComfortable ? "Compact rows" : "Comfortable rows"}
          </Button>
        </div>
      }
    >
      <DataTable
        label="Invoices"
        density={isComfortable ? "comfortable" : "compact"}
        columns={[
          {
            id: "number",
            title: "Number",
            render: ({ id }) => <TextLink href="#tables">{id}</TextLink>,
          },
          {
            id: "customer",
            title: "Customer",
            isSortable: true,
            render: ({ customer, color }) => (
              <span className="flex items-center gap-2.25">
                <InitialsTile name={customer} color={color} />
                {customer}
              </span>
            ),
          },
          {
            id: "due",
            title: "Due",
            isWideOnly: true,
            render: ({ due }) => due,
          },
          {
            id: "status",
            title: "Status",
            render: ({ status, tone }) => (
              <StatusChip tone={tone}>{status}</StatusChip>
            ),
          },
          {
            id: "owed",
            title: "Still owed",
            align: "end",
            render: ({ owed }) => owed,
          },
        ]}
        rows={rows}
        rowName={({ id }) => `Invoice ${id}`}
        emptyMessage="No invoices match this filter."
        totals={
          filter === "all" ? [{ number: "Total", owed: "10,850.00" }] : []
        }
        selectedIds={selected}
        onSelectionChange={setSelected}
        sort={sort}
        onSortChange={setSort}
      />
    </Card>
  );
};
