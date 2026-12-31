import { ListBox, ListBoxItem, Popover } from "react-aria-components";
import { POPOVER } from "../constants/field-classes.js";
import { LABELS } from "../constants/labels.js";
import { joinClasses } from "../helpers/join-classes.js";
import { Icon } from "./icon.js";

export interface Option {
  readonly id: string;
  readonly label: string;
}

/** The list that opens under a select or a search. */
export const OptionList = ({
  options,
}: {
  readonly options?: readonly Option[];
}) => (
  <Popover
    offset={4}
    className={joinClasses(POPOVER, "min-w-(--trigger-width)")}
  >
    <ListBox
      {...(options && { items: options })}
      renderEmptyState={() => (
        <div className="px-2.5 py-1.5 text-muted">{LABELS.nothingMatches}</div>
      )}
      className="max-h-72 overflow-auto p-1 outline-none"
    >
      {({ id, label }: Option) => (
        <ListBoxItem
          id={id}
          textValue={label}
          className="flex min-h-row cursor-pointer items-center justify-between gap-3 rounded-option px-2.5 -outline-offset-2 data-focused:bg-accent-soft data-focused:text-accent-ink max-md:min-h-touch"
        >
          {({ isSelected }) => (
            <>
              {label}
              {isSelected && <Icon name="check" size={14} />}
            </>
          )}
        </ListBoxItem>
      )}
    </ListBox>
  </Popover>
);
