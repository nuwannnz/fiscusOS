import { LOCALE } from "../../../shell/constants/shell.js";

/** In the person's own time zone, such as 04 Dec 2026, 09:30. */
export const formatTime = (time: string): string =>
  new Date(time).toLocaleString(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
