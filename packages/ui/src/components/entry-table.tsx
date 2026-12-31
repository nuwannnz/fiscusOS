import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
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
import { ENTRY_CONTROL } from "../constants/entry-classes.js";
import { LABELS } from "../constants/labels.js";
import { columnWidth } from "../helpers/column-width.js";
import { focusCell } from "../helpers/focus-in-table.js";
import { hasLineAfter } from "../helpers/has-line-after.js";
import { joinClasses } from "../helpers/join-classes.js";
import { Button } from "./button.js";
import { EntryChoice } from "./entry-choice.js";
import { Icon } from "./icon.js";
import { KeyHint } from "./key-hint.js";
import type { Option } from "./option-list.js";

export type EntryColumn = {
  readonly id: string;
  readonly title: string;
  readonly width?: string | number;
  /** Hidden on phones. */
  readonly isWideOnly?: boolean;
} & (
  | { readonly kind: "text" | "amount" }
  | { readonly kind: "choice"; readonly options: readonly Option[] }
);

export interface EntryLine {
  readonly id: string;
  /** What the person typed, or the chosen option's id, for each column id. */
  readonly values: Readonly<Record<string, string>>;
  readonly errors?: Readonly<Record<string, string>>;
}

export interface EntryTableProps {
  readonly label: string;
  readonly columns: readonly EntryColumn[];
  readonly lines: readonly EntryLine[];
  /** Already added up and formatted. This table never does arithmetic. */
  readonly totals?: Readonly<Record<string, ReactNode>>;
  readonly onChange: (lineId: string, columnId: string, value: string) => void;
  /** Runs when a text or amount cell loses focus, so its value can be tidied. */
  readonly onLeaveCell?: (lineId: string, columnId: string) => void;
  readonly onAddLine: () => void;
  readonly onRemoveLine: (lineId: string) => void;
  readonly isReadOnly?: boolean;
}

export const EntryTable = ({
  label,
  columns,
  lines,
  totals,
  onChange,
  onLeaveCell,
  onAddLine,
  onRemoveLine,
  isReadOnly = false,
}: EntryTableProps) => {
  const tableId = useId();
  const table = useRef<HTMLTableElement>(null);
  const rowToFocus = useRef<number>(undefined);

  useEffect(() => {
    if (rowToFocus.current === undefined || !table.current) return;
    focusCell(table.current, rowToFocus.current, 0);
    rowToFocus.current = undefined;
  }, [lines.length]);

  const addLine = () => {
    rowToFocus.current = lines.length;
    onAddLine();
  };
  const removeLine = (lineId: string, row: number) => {
    rowToFocus.current = Math.min(row, lines.length - 2);
    onRemoveLine(lineId);
  };
  const moveFocus = (
    event: KeyboardEvent<HTMLInputElement>,
    row: number,
    column: number,
  ) => {
    if (!table.current) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const next = event.key === "ArrowUp" ? row - 1 : row + 1;
      if (focusCell(table.current, next, column)) event.preventDefault();
    } else if (event.key === "Enter" && column === columns.length - 1) {
      event.preventDefault();
      if (!focusCell(table.current, row + 1, 0) && !isReadOnly) addLine();
    }
  };

  const columnIds = columns.map(({ id }) => id);
  const cellClass = ({ kind, isWideOnly }: EntryColumn) =>
    joinClasses(
      TABLE_CELL,
      TABLE_ALIGNMENTS[kind === "amount" ? "end" : "start"],
      isWideOnly && WIDE_ONLY,
    );
  const spaced = joinClasses(TABLE_CELL_SPACE, TABLE_DENSITIES.compact);

  const renderCell = (line: EntryLine, row: number, index: number) => {
    const column = columns[index];
    if (!column) return null;
    const value = line.values[column.id] ?? "";
    const error = line.errors?.[column.id];
    const errorId = error && `${tableId}-${line.id}-${column.id}`;
    const name = `${column.title}, line ${row + 1}`;
    const className = joinClasses(
      ENTRY_CONTROL,
      column.kind === "amount" && "text-right",
      error !== undefined && "inset-ring-2 inset-ring-negative",
    );
    return (
      <td key={column.id} className={cellClass(column)}>
        {column.kind === "choice" ? (
          <EntryChoice
            name={name}
            options={column.options}
            value={value}
            onChange={(id) => onChange(line.id, column.id, id)}
            isReadOnly={isReadOnly}
            className={className}
            errorId={errorId}
          />
        ) : (
          <input
            type="text"
            aria-label={name}
            aria-invalid={error !== undefined}
            aria-describedby={errorId}
            inputMode={column.kind === "amount" ? "decimal" : "text"}
            autoComplete="off"
            value={value}
            readOnly={isReadOnly}
            className={className}
            onChange={(event) =>
              onChange(line.id, column.id, event.target.value)
            }
            onBlur={() => onLeaveCell?.(line.id, column.id)}
            onKeyDown={(event) => moveFocus(event, row, index)}
          />
        )}
        {error && (
          <p
            id={errorId}
            className="px-2.5 py-1 text-label whitespace-normal text-negative"
          >
            {error}
          </p>
        )}
      </td>
    );
  };

  return (
    <div className="flex flex-col gap-2.5">
      <table
        ref={table}
        aria-label={label}
        className={joinClasses(TABLE, "max-md:table-fixed")}
      >
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                style={columnWidth(column.width)}
                className={joinClasses(
                  cellClass(column),
                  spaced,
                  TABLE_HEAD_CELL,
                  COLUMN_WIDTH,
                  column.kind === "amount" && "max-md:w-23",
                )}
              >
                {column.title}
              </th>
            ))}
            {!isReadOnly && (
              <td
                className={joinClasses(
                  TABLE_CELL,
                  TABLE_HEAD_CELL,
                  "w-11 max-md:w-9",
                )}
              />
            )}
          </tr>
        </thead>
        <tbody>
          {lines.map((line, row) => (
            <tr key={line.id}>
              {columns.map((_column, index) => renderCell(line, row, index))}
              {!isReadOnly && (
                <td className={TABLE_CELL}>
                  <button
                    type="button"
                    aria-label={`${LABELS.removeLine} ${row + 1}`}
                    onClick={() => removeLine(line.id, row)}
                    className="grid h-row w-full cursor-pointer place-items-center text-muted -outline-offset-2 hover:text-negative max-md:h-touch"
                  >
                    <Icon name="remove" size={12} />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
        {totals && (
          <tfoot>
            <tr className="group/row">
              {columns.map((column, index) => (
                <td
                  key={column.id}
                  className={joinClasses(
                    cellClass(column),
                    spaced,
                    TABLE_TOTAL_CELL,
                    !hasLineAfter(columnIds, totals, index) && NO_LINE_AFTER,
                  )}
                >
                  {totals[column.id]}
                </td>
              ))}
              {!isReadOnly && (
                <td className={joinClasses(TABLE_CELL, TABLE_TOTAL_CELL)} />
              )}
            </tr>
          </tfoot>
        )}
      </table>
      {!isReadOnly && (
        <div className="flex flex-wrap items-center gap-3">
          <Button icon="add" onPress={addLine}>
            {LABELS.addLine}
          </Button>
          <span className="max-md:hidden">
            <KeyHint keys={[LABELS.enterKey]}>{LABELS.addLineHint}</KeyHint>
          </span>
        </div>
      )}
    </div>
  );
};
