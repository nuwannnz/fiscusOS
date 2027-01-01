import type { ReactNode } from "react";
import { Link } from "react-aria-components";

export interface TopBarTab {
  readonly id: string;
  readonly label: string;
  readonly href: string;
}

export interface TopBarProps {
  readonly title: string;
  readonly tabs: readonly TopBarTab[];
  readonly current: string;
  /** Left out where no business is open. */
  readonly businessName?: string;
  /** Icon buttons, at the far end. */
  readonly children?: ReactNode;
}

export const TopBar = ({
  title,
  tabs,
  current,
  businessName,
  children,
}: TopBarProps) => (
  <header className="flex flex-wrap items-center gap-x-4.5 border-b border-line-card bg-surface px-5">
    <strong className="text-[16px] font-semibold tracking-[-0.01em] max-md:hidden">
      {title}
    </strong>
    <nav
      aria-label={title}
      className="flex gap-1 self-stretch max-md:order-1 max-md:basis-full max-md:overflow-x-auto"
    >
      {tabs.map(({ id, label, href }) => (
        <Link
          key={id}
          href={href}
          {...(id === current && { "aria-current": "page" })}
          className="flex min-h-topbar flex-none items-center border-b-2 border-transparent px-2.5 font-medium text-muted -outline-offset-2 data-hovered:text-ink aria-[current]:border-accent aria-[current]:text-accent-ink"
        >
          {label}
        </Link>
      ))}
    </nav>
    <div className="ml-auto flex items-center gap-2 py-2 max-md:ml-0 max-md:flex-1">
      {businessName !== undefined && (
        <span className="mr-2 font-medium whitespace-nowrap max-md:mr-auto">
          {businessName}
        </span>
      )}
      {children}
    </div>
  </header>
);
