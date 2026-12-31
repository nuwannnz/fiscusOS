import { Button, Link } from "react-aria-components";
import { LABELS } from "../constants/labels.js";
import { joinClasses } from "../helpers/join-classes.js";
import { Icon, type IconName } from "./icon.js";
import { Logo } from "./logo.js";
import { WithTooltip } from "./with-tooltip.js";

export interface SideMenuItem {
  readonly id: string;
  readonly label: string;
  readonly icon: IconName;
  readonly href: string;
}

export interface SideMenuProps {
  readonly items: readonly SideMenuItem[];
  readonly current: string;
  readonly isFolded: boolean;
  readonly onFoldChange: (isFolded: boolean) => void;
}

/** On phones it becomes a row of links that scrolls sideways. */
export const SideMenu = ({
  items,
  current,
  isFolded,
  onFoldChange,
}: SideMenuProps) => {
  const foldLabel = isFolded ? LABELS.openMenu : LABELS.foldMenu;
  return (
    <div
      className={joinClasses(
        "flex-none border-line-card bg-surface p-2 max-md:border-b md:sticky md:top-0 md:h-dvh md:border-r",
        isFolded ? "md:w-menu-folded" : "md:w-menu",
      )}
    >
      <div
        className={joinClasses(
          "mb-2 flex items-center justify-between gap-1.5 max-md:hidden",
          isFolded ? "flex-col" : "pl-0.75",
        )}
      >
        <Logo />
        <WithTooltip text={foldLabel} placement="right">
          <Button
            aria-label={foldLabel}
            onPress={() => onFoldChange(!isFolded)}
            className="grid size-9 cursor-pointer place-items-center rounded-control text-muted data-hovered:bg-surface-soft data-hovered:text-ink"
          >
            <Icon name="fold" size={18} />
          </Button>
        </WithTooltip>
      </div>
      <nav
        aria-label={LABELS.mainMenu}
        className="flex gap-0.5 max-md:overflow-x-auto max-md:p-1 md:flex-col"
      >
        {items.map(({ id, label, icon, href }) => (
          <WithTooltip
            key={id}
            text={label}
            placement="right"
            isDisabled={!isFolded}
          >
            <Link
              href={href}
              {...(id === current && { "aria-current": "page" })}
              className="flex h-10 flex-none items-center gap-2.5 rounded-menu px-3 font-medium text-ink-soft data-hovered:bg-surface-soft data-hovered:text-ink aria-[current]:bg-accent-soft aria-[current]:text-accent-ink max-md:h-touch"
            >
              <Icon name={icon} size={18} />
              <span className={joinClasses(isFolded && "md:sr-only")}>
                {label}
              </span>
            </Link>
          </WithTooltip>
        ))}
      </nav>
    </div>
  );
};
