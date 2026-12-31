import { TILE_COLORS } from "../constants/tones.js";
import { initials } from "../helpers/initials.js";
import { joinClasses } from "../helpers/join-classes.js";

export interface InitialsTileProps {
  /** Show the full name beside the tile. The tile itself is not read out. */
  readonly name: string;
  readonly color?: keyof typeof TILE_COLORS;
  /** Small tiles are hidden on phones, to leave room for the name. */
  readonly size?: "small" | "large";
}

export const InitialsTile = ({
  name,
  color = "blue",
  size = "small",
}: InitialsTileProps) => (
  <span
    aria-hidden
    className={joinClasses(
      "inline-grid flex-none place-items-center font-semibold",
      size === "large"
        ? "size-10 rounded-control text-heading"
        : "size-5.5 rounded-chip text-[11px] max-md:hidden",
      TILE_COLORS[color],
    )}
  >
    {initials(name)}
  </span>
);
