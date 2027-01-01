import type { ReactNode } from "react";
import {
  Button as AriaButton,
  Link as AriaLink,
  type PressEvent,
} from "react-aria-components";
import { buttonClass, type ButtonVariant } from "../helpers/button-class.js";
import { omitUndefined } from "../helpers/omit-undefined.js";
import { Icon, type IconName } from "./icon.js";
import { WithTooltip } from "./with-tooltip.js";

type ButtonContent =
  | {
      readonly children: ReactNode;
      readonly icon?: IconName;
      readonly label?: never;
    }
  | {
      readonly children?: never;
      readonly icon: IconName;
      /** Spoken name of an icon button, also shown as its tooltip. */
      readonly label: string;
    };

interface ButtonLook {
  /** Use `primary` once per screen. */
  readonly variant?: ButtonVariant;
}

export type ButtonProps = ButtonContent &
  ButtonLook & {
    readonly type?: "button" | "submit";
    /** The ID of the form to submit, for a button outside it. */
    readonly form?: string;
    readonly isDisabled?: boolean;
    /** Blocks further presses while the action runs, and keeps focus. */
    readonly isPending?: boolean;
    /** Whether the content this button controls is showing. */
    readonly isExpanded?: boolean;
    readonly onPress?: (event: PressEvent) => void;
  };

export type ButtonLinkProps = ButtonContent &
  ButtonLook & { readonly href: string };

const renderContent = ({ icon, children }: ButtonContent) => (
  <>
    {icon && <Icon name={icon} size={children ? 14 : 16} />}
    {children}
  </>
);

export const Button = ({
  variant = "secondary",
  type = "button",
  form,
  isDisabled = false,
  isPending = false,
  isExpanded,
  onPress,
  ...content
}: ButtonProps) => {
  const button = (
    <AriaButton
      type={type}
      isDisabled={isDisabled}
      isPending={isPending}
      className={buttonClass(variant, content.label !== undefined)}
      {...omitUndefined({
        form,
        onPress,
        "aria-expanded": isExpanded,
        "aria-label": content.label,
      })}
    >
      {renderContent(content)}
    </AriaButton>
  );
  return content.label === undefined ? (
    button
  ) : (
    <WithTooltip text={content.label}>{button}</WithTooltip>
  );
};

export const ButtonLink = ({
  variant = "secondary",
  href,
  ...content
}: ButtonLinkProps) => {
  const link = (
    <AriaLink
      href={href}
      className={buttonClass(variant, content.label !== undefined)}
      {...omitUndefined({ "aria-label": content.label })}
    >
      {renderContent(content)}
    </AriaLink>
  );
  return content.label === undefined ? (
    link
  ) : (
    <WithTooltip text={content.label}>{link}</WithTooltip>
  );
};
