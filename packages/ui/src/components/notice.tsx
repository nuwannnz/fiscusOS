import type { ReactNode } from "react";
import { NOTICE_TONES } from "../constants/tones.js";
import { joinClasses } from "../helpers/join-classes.js";

export interface NoticeProps {
  readonly tone?: keyof typeof NOTICE_TONES;
  readonly title: string;
  /** For a problem, say what to do next. */
  readonly children: ReactNode;
  readonly action?: ReactNode;
  /** Interrupts a screen reader. Use it when something the person did has failed. */
  readonly isUrgent?: boolean;
}

export const Notice = ({
  tone = "neutral",
  title,
  children,
  action,
  isUrgent = false,
}: NoticeProps) => (
  <div
    role={isUrgent ? "alert" : "status"}
    className={joinClasses(
      "flex flex-col items-start gap-2 rounded-card px-5 py-4.5",
      NOTICE_TONES[tone].panel,
    )}
  >
    <h2
      className={joinClasses(
        "text-title font-semibold",
        NOTICE_TONES[tone].title,
      )}
    >
      {title}
    </h2>
    <p className="text-pretty">{children}</p>
    {action}
  </div>
);
