import { ICONS } from "../constants/icons.js";

export type IconName = keyof typeof ICONS;

export interface IconProps {
  readonly name: IconName;
  readonly size?: number;
  /** Spoken name. Leave out when text sits beside the icon. */
  readonly label?: string;
}

export const Icon = ({ name, size = 16, label }: IconProps) => (
  <svg
    className="block flex-none"
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...(label
      ? { role: "img", "aria-label": label }
      : { "aria-hidden": true })}
  >
    <path d={ICONS[name]} />
  </svg>
);
