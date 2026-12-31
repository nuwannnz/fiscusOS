import type { CalendarDate } from "@internationalized/date";
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  Label,
  Popover,
} from "react-aria-components";
import {
  FIELD_CONTROL,
  FIELD_ICON_BUTTON,
  FIELD_LABEL,
  FIELD_WRAPPER,
  POPOVER,
} from "../constants/field-classes.js";
import { joinClasses } from "../helpers/join-classes.js";
import { omitUndefined } from "../helpers/omit-undefined.js";
import { FieldMessage, type FieldMessageProps } from "./field-message.js";
import { Icon } from "./icon.js";

export interface DateFieldProps extends FieldMessageProps {
  readonly label: string;
  readonly value: CalendarDate | null;
  readonly onChange: (date: CalendarDate | null) => void;
  /** First date that can be picked, such as the start of the open period. */
  readonly earliest?: CalendarDate;
  readonly latest?: CalendarDate;
  readonly isDisabled?: boolean;
}

export const DateField = ({
  label,
  value,
  onChange,
  help,
  error,
  earliest,
  latest,
  isDisabled = false,
}: DateFieldProps) => (
  <DatePicker
    className={FIELD_WRAPPER}
    value={value}
    onChange={onChange}
    isInvalid={error !== undefined}
    isDisabled={isDisabled}
    validationBehavior="aria"
    shouldForceLeadingZeros
    {...omitUndefined({ minValue: earliest, maxValue: latest })}
  >
    <Label className={FIELD_LABEL}>{label}</Label>
    <Group className={joinClasses(FIELD_CONTROL, "flex items-center pr-1")}>
      <DateInput className="flex min-w-0 flex-1 pl-2.5 tabular-nums">
        {(segment) => (
          <DateSegment
            segment={segment}
            className="rounded-[3px] px-px data-focused:bg-accent-soft data-focused:text-accent-ink data-placeholder:text-muted"
          />
        )}
      </DateInput>
      <Button className={FIELD_ICON_BUTTON}>
        <Icon name="calendar" size={14} />
      </Button>
    </Group>
    <FieldMessage help={help} error={error} />
    <Popover offset={4} className={POPOVER}>
      <Dialog className="p-3 outline-none">
        <Calendar>
          <div className="mb-2 flex items-center justify-between">
            <Button slot="previous" className={FIELD_ICON_BUTTON}>
              <Icon name="back" size={14} />
            </Button>
            <Heading className="text-body font-semibold" />
            <Button slot="next" className={FIELD_ICON_BUTTON}>
              <Icon name="forward" size={14} />
            </Button>
          </div>
          <CalendarGrid className="text-center tabular-nums [&_th]:pb-1 [&_th]:text-label [&_th]:font-medium [&_th]:text-muted">
            {(date) => (
              <CalendarCell
                date={date}
                className="grid size-8 cursor-pointer place-items-center rounded-option data-disabled:cursor-default data-disabled:text-muted data-hovered:bg-surface-soft data-outside-month:hidden data-selected:bg-primary data-selected:text-on-primary data-unavailable:line-through"
              />
            )}
          </CalendarGrid>
        </Calendar>
      </Dialog>
    </Popover>
  </DatePicker>
);
