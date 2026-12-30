import { joinClasses } from "../helpers/join-classes.js";

export interface FigureProps {
  readonly label: string;
  /** Already formatted, such as "$3,280.00". */
  readonly amount: string;
  /** Use `large` once per screen, for the amount the screen is about. */
  readonly variant?: "large" | "medium" | "tile";
}

export const Figure = ({ label, amount, variant = "large" }: FigureProps) => {
  const isTile = variant === "tile";
  return (
    <dl
      className={joinClasses(
        "flex flex-col tabular-nums",
        isTile && "rounded-control bg-surface-soft px-3 py-2.5",
      )}
    >
      <dt className={joinClasses("text-label text-muted", isTile && "order-1")}>
        {label}
      </dt>
      <dd
        className={joinClasses(
          "font-semibold",
          variant === "large" && "text-figure",
          variant === "medium" && "text-figure-medium",
          isTile && "text-title",
        )}
      >
        {amount}
      </dd>
    </dl>
  );
};
