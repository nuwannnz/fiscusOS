import type { ReactNode } from "react";
import {
  Cell,
  Checkbox,
  Column,
  Row,
  Table,
  TableBody,
  TableFooter,
  TableHeader,
} from "react-aria-components";
import {
  COLUMN_WIDTH,
  NO_LINE_AFTER,
  TABLE,
  TABLE_ALIGNMENTS,
  TABLE_CELL,
  TABLE_CELL_SPACE,
  TABLE_DENSITIES,
  TABLE_HEAD_CELL,
  TABLE_TOTAL_CELL,
  WIDE_ONLY,
} from "../constants/table-classes.js";
import { columnWidth } from "../helpers/column-width.js";
import { hasLineAfter } from "../helpers/has-line-after.js";
import { joinClasses } from "../helpers/join-classes.js";
import { omitUndefined } from "../helpers/omit-undefined.js";
import { CheckboxMark } from "./checkbox-mark.js";
import { Icon } from "./icon.js";

export interface DataTableColumn<Item> {
  readonly id: string;
  readonly title: string;
  /** Use `end` for amounts, so their digits line up. */
  readonly align?: keyof typeof TABLE_ALIGNMENTS;
  readonly width?: string | number;
  /** Hidden on phones. */
  readonly isWideOnly?: boolean;
  readonly isSortable?: boolean;
  readonly render: (item: Item) => ReactNode;
}

export interface DataTableSort {
  readonly columnId: string;
  readonly direction: "ascending" | "descending";
}

export interface DataTableProps<Item extends { readonly id: string }> {
  readonly label: string;
  /** The first column names the row. */
  readonly columns: readonly DataTableColumn<Item>[];
  readonly rows: readonly Item[];
  /** Spoken name of a row, such as "Invoice 1042". */
  readonly rowName: (item: Item) => string;
  readonly emptyMessage: ReactNode;
  /** Total rows, with a value for each column id that needs one. */
  readonly totals?: readonly Readonly<Record<string, ReactNode>>[];
  readonly density?: keyof typeof TABLE_DENSITIES;
  readonly selectedIds?: ReadonlySet<string>;
  /** Turns on selection. */
  readonly onSelectionChange?: (ids: ReadonlySet<string>) => void;
  readonly sort?: DataTableSort;
  /** The table only asks for the new order. The caller sorts the rows. */
  readonly onSortChange?: (sort: DataTableSort) => void;
  readonly onOpenRow?: (id: string) => void;
}

const SelectionCheckbox = () => (
  <Checkbox
    slot="selection"
    className="group/check grid min-h-7 min-w-9 cursor-pointer place-items-center max-md:min-h-touch max-md:min-w-7"
  >
    {(state) => <CheckboxMark {...state} />}
  </Checkbox>
);

export const DataTable = <Item extends { readonly id: string }>({
  label,
  columns,
  rows,
  rowName,
  emptyMessage,
  totals = [],
  density = "compact",
  selectedIds,
  onSelectionChange,
  sort,
  onSortChange,
  onOpenRow,
}: DataTableProps<Item>) => {
  const columnIds = columns.map(({ id }) => id);
  const canSelect = onSelectionChange !== undefined;
  const cellClass = ({ align = "start", isWideOnly }: DataTableColumn<Item>) =>
    joinClasses(
      TABLE_CELL,
      TABLE_CELL_SPACE,
      TABLE_DENSITIES[density],
      TABLE_ALIGNMENTS[align],
      isWideOnly && WIDE_ONLY,
    );
  const bodyCell =
    "group-last/row:border-b-0 group-data-hovered/row:bg-row-hover group-data-selected/row:bg-row-selected";
  const selectionCell = joinClasses(TABLE_CELL, "w-9 max-md:w-7");

  return (
    <div className="overflow-x-auto">
      <Table
        aria-label={label}
        className={TABLE}
        selectionMode={canSelect ? "multiple" : "none"}
        {...(selectedIds && { selectedKeys: selectedIds })}
        {...(onSelectionChange && {
          onSelectionChange: (keys) =>
            onSelectionChange(
              new Set(
                keys === "all"
                  ? rows.map(({ id }) => id)
                  : [...keys].map(String),
              ),
            ),
        })}
        {...(sort && {
          sortDescriptor: { column: sort.columnId, direction: sort.direction },
        })}
        {...(onSortChange && {
          onSortChange: ({ column, direction }) =>
            onSortChange({ columnId: String(column), direction }),
        })}
        {...omitUndefined({
          onRowAction:
            onOpenRow && ((key: string | number) => onOpenRow(String(key))),
        })}
      >
        <TableHeader>
          {canSelect && (
            <Column className={joinClasses(selectionCell, TABLE_HEAD_CELL)}>
              <SelectionCheckbox />
            </Column>
          )}
          {columns.map((column, index) => (
            <Column
              key={column.id}
              id={column.id}
              isRowHeader={index === 0}
              allowsSorting={column.isSortable ?? false}
              className={joinClasses(
                cellClass(column),
                TABLE_HEAD_CELL,
                COLUMN_WIDTH,
                column.isSortable && "cursor-pointer data-hovered:text-ink",
              )}
              style={columnWidth(column.width)}
            >
              {({ sortDirection }) => (
                <span className="inline-flex items-center gap-1">
                  {column.title}
                  {sortDirection && (
                    <Icon
                      name={sortDirection === "ascending" ? "up" : "down"}
                      size={12}
                    />
                  )}
                </span>
              )}
            </Column>
          ))}
        </TableHeader>
        <TableBody
          renderEmptyState={() => (
            <div className="px-4 py-8 text-center text-muted">
              {emptyMessage}
            </div>
          )}
        >
          {rows.map((item) => (
            <Row
              key={item.id}
              id={item.id}
              textValue={rowName(item)}
              className={joinClasses(
                "group/row -outline-offset-2",
                onOpenRow && "cursor-pointer",
              )}
            >
              {canSelect && (
                <Cell className={joinClasses(selectionCell, bodyCell)}>
                  <SelectionCheckbox />
                </Cell>
              )}
              {columns.map((column) => (
                <Cell
                  key={column.id}
                  className={joinClasses(
                    cellClass(column),
                    "font-normal",
                    bodyCell,
                  )}
                >
                  {column.render(item)}
                </Cell>
              ))}
            </Row>
          ))}
        </TableBody>
        {totals.length > 0 && (
          <TableFooter>
            {totals.map((total, index) => (
              <Row key={index} id={`total-${index}`} className="group/row">
                {canSelect && (
                  <Cell
                    className={joinClasses(
                      selectionCell,
                      TABLE_TOTAL_CELL,
                      NO_LINE_AFTER,
                    )}
                  >
                    {null}
                  </Cell>
                )}
                {columns.map((column, position) => (
                  <Cell
                    key={column.id}
                    className={joinClasses(
                      cellClass(column),
                      TABLE_TOTAL_CELL,
                      !hasLineAfter(columnIds, total, position) &&
                        NO_LINE_AFTER,
                    )}
                  >
                    {total[column.id]}
                  </Cell>
                ))}
              </Row>
            ))}
          </TableFooter>
        )}
      </Table>
    </div>
  );
};
