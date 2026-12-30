export const createBarrier = (parties: number): (() => Promise<void>) => {
  let remaining = parties;
  let open = (): void => {};
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return () => {
    remaining -= 1;
    if (remaining === 0) open();
    return opened;
  };
};
