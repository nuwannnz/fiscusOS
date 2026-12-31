import type { ReactNode } from "react";
import { Link } from "react-aria-components";

export interface TextLinkProps {
  readonly href: string;
  readonly children: ReactNode;
}

export const TextLink = ({ href, children }: TextLinkProps) => (
  <Link
    href={href}
    className="text-accent underline underline-offset-2 data-hovered:text-accent-ink"
  >
    {children}
  </Link>
);
