import { useEffect, useRef } from "react";

/** Moves focus to the new page, so that keyboards and screen readers start there. */
export const useFocusOnNavigation = (pathname: string) => {
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    main.current?.focus();
  }, [pathname]);
  return main;
};
