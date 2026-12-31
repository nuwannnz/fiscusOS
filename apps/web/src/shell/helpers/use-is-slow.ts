import { useEffect, useState } from "react";
import { LOADING_DELAY_MS } from "../constants/shell.js";

export const useIsSlow = (isLoading: boolean) => {
  const [isSlow, setSlow] = useState(false);
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setSlow(true), LOADING_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [isLoading]);
  return isSlow;
};
