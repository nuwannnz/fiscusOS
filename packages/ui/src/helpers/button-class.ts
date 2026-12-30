import { BUTTON_BASE, BUTTON_VARIANTS } from "../constants/button-classes.js";
import { joinClasses } from "./join-classes.js";

export type ButtonVariant = keyof typeof BUTTON_VARIANTS;

export const buttonClass = (variant: ButtonVariant, isIconOnly: boolean) =>
  joinClasses(
    BUTTON_BASE,
    BUTTON_VARIANTS[variant],
    isIconOnly ? "w-control max-md:w-touch" : "px-3.25",
  );
