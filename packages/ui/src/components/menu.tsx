import type { ReactElement } from "react";
import {
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  MenuTrigger,
  Popover,
} from "react-aria-components";
import { LIST_ITEM, POPOVER } from "../constants/field-classes.js";
import { joinClasses } from "../helpers/join-classes.js";
import { omitUndefined } from "../helpers/omit-undefined.js";
import { Icon, type IconName } from "./icon.js";

export type MenuItem = {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly isDisabled?: boolean;
  /** For an action that is hard to undo. Ask in a `Dialog` before doing it. */
  readonly isDanger?: boolean;
} & (
  | { readonly onSelect: () => void; readonly href?: never }
  | { readonly href: string; readonly onSelect?: never }
);

export interface MenuProps {
  /** The `Button` that opens the menu. Its name also names the menu. */
  readonly trigger: ReactElement;
  readonly items: readonly MenuItem[];
}

/** Actions behind one button. To choose a value, use `SelectField`. */
export const Menu = ({ trigger, items }: MenuProps) => (
  <MenuTrigger>
    {trigger}
    <Popover offset={4} className={joinClasses(POPOVER, "min-w-44")}>
      <AriaMenu className="max-h-72 overflow-auto p-1 outline-none">
        {items.map(
          ({ id, label, icon, isDisabled, isDanger, href, onSelect }) => (
            <AriaMenuItem
              key={id}
              id={id}
              textValue={label}
              isDisabled={isDisabled ?? false}
              className={joinClasses(
                LIST_ITEM,
                "data-disabled:cursor-default data-disabled:text-muted",
                isDanger
                  ? "text-negative data-focused:bg-negative-soft"
                  : "data-focused:bg-accent-soft data-focused:text-accent-ink",
              )}
              {...omitUndefined({ href, onAction: onSelect })}
            >
              {icon && <Icon name={icon} size={14} />}
              {label}
            </AriaMenuItem>
          ),
        )}
      </AriaMenu>
    </Popover>
  </MenuTrigger>
);
