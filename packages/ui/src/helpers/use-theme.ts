import { useCallback, useSyncExternalStore } from "react";
import { DARK_QUERY } from "../constants/themes.js";

export type Theme = "light" | "dark";

const darkQuery = () =>
  typeof matchMedia === "function" ? matchMedia(DARK_QUERY) : undefined;

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  const query = darkQuery();
  query?.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    query?.removeEventListener("change", onChange);
  };
};

const readTheme = (): Theme => {
  const chosen = document.documentElement.dataset["theme"];
  if (chosen === "light" || chosen === "dark") return chosen;
  return darkQuery()?.matches ? "dark" : "light";
};

/** Follows the device until a theme is chosen. */
export const useTheme = () => {
  const theme = useSyncExternalStore(subscribe, readTheme);
  const setTheme = useCallback((chosen: Theme) => {
    document.documentElement.dataset["theme"] = chosen;
  }, []);
  return [theme, setTheme] as const;
};
