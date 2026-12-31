import { BAR_KINDS } from "../constants/tones.js";
import { joinClasses } from "../helpers/join-classes.js";

export interface MoneyBarPart {
  readonly label: string;
  /** Already formatted, such as "1,150.00". */
  readonly amount: string;
  /** Size relative to the other parts. Used only to draw the bar. */
  readonly share: number;
  readonly kind: keyof typeof BAR_KINDS;
}

export const MoneyBar = ({
  parts,
}: {
  readonly parts: readonly MoneyBarPart[];
}) => {
  const shown = parts.filter(({ share }) => share > 0);
  return (
    <div>
      <div
        role="img"
        aria-label={shown
          .map(({ amount, label }) => `${amount} ${label}`)
          .join(", ")}
        className="flex h-3 gap-0.5"
      >
        {shown.map(({ label, share, kind }) => (
          <div
            key={label}
            style={{ flexGrow: share }}
            className={joinClasses(
              "min-w-1 basis-0 rounded-[2px] first:rounded-l-[6px] last:rounded-r-[6px]",
              BAR_KINDS[kind],
            )}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-11 gap-y-1.5 tabular-nums">
        {parts.map(({ label, amount, kind }) => (
          <li key={label}>
            <strong className="block font-semibold">{amount}</strong>
            <span className="flex items-center gap-1.5 text-label text-muted">
              <span
                aria-hidden
                className={joinClasses("size-2 rounded-[3px]", BAR_KINDS[kind])}
              />
              {label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
