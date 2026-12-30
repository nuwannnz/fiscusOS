import type { CSSProperties } from "react";

/** Passes a width to the `COLUMN_WIDTH` class. */
export const columnWidth = (width: string | number | undefined) =>
  width === undefined
    ? {}
    : ({
        "--column-width": typeof width === "number" ? `${width}px` : width,
      } as CSSProperties);
