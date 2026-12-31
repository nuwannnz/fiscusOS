const findControl = (cell: Element | undefined) =>
  cell?.querySelector<HTMLElement>("input, button, a");

export const focusCell = (table: Element, row: number, column: number) => {
  const cell = table.querySelectorAll("tbody > tr")[row]?.children[column];
  const control = findControl(cell);
  if (!control) return false;
  control.focus();
  if (control instanceof HTMLInputElement) control.select();
  return true;
};
