import { useId, type ReactNode } from "react";

export interface CardProps {
  readonly title: ReactNode;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}

export const Card = ({ title, action, children }: CardProps) => {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col gap-2.5 rounded-card border border-line-card bg-surface p-4 pt-3.5 shadow-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <h2 id={titleId} className="text-heading font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
};
