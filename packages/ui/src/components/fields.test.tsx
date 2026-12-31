import { CalendarDate } from "@internationalized/date";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { I18nProvider } from "react-aria-components";
import { expect, test, vi } from "vitest";
import { ACCOUNTS } from "../test/constants/accounts.js";
import { findAccessibilityProblems } from "../test/helpers/find-accessibility-problems.js";
import { readDescription } from "../test/helpers/read-description.js";
import { Checkbox } from "./checkbox.js";
import { DateField } from "./date-field.js";
import { SearchSelectField } from "./search-select-field.js";
import { SelectField } from "./select-field.js";
import { TextField } from "./text-field.js";

test("a text field reads out its help, then its error instead", () => {
  const field = { label: "Amount", value: "0", onChange: vi.fn() };
  const { rerender } = render(<TextField {...field} help="Leaves 0 owing" />);
  const describe = () => readDescription(screen.getByLabelText("Amount"));
  expect(describe()).toBe("Leaves 0 owing");
  rerender(
    <TextField {...field} help="Leaves 0 owing" error="Enter more than 0." />,
  );
  expect(describe()).toBe("Enter more than 0.");
  expect(screen.getByLabelText("Amount").getAttribute("aria-invalid")).toBe(
    "true",
  );
});

test("a password is hidden, typed by keyboard and named to password managers", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <TextField
      label="Password"
      type="password"
      autoComplete="current-password"
      value=""
      onChange={onChange}
      isRequired
      error="Enter your password."
    />,
  );
  const field = screen.getByLabelText("Password");
  await user.tab();
  expect(document.activeElement).toBe(field);
  await user.keyboard("a");
  expect(onChange).toHaveBeenCalledWith("a");
  expect(field.getAttribute("type")).toBe("password");
  expect(field.getAttribute("autocomplete")).toBe("current-password");
  expect(field.getAttribute("aria-required")).toBe("true");
  expect(readDescription(field)).toBe("Enter your password.");
});

test.each([
  ["a select", SelectField, "button"],
  ["a search", SearchSelectField, "combobox"],
] as const)("%s reads out its error", (_name, Field, role) => {
  render(
    <Field
      label="Account"
      options={ACCOUNTS}
      value={null}
      onChange={vi.fn()}
      help="Type a name"
      error="Choose an account."
    />,
  );
  const [field] = screen.getAllByRole(role, { name: /Account/ });
  if (!field) throw new Error("Missing the field");
  expect(readDescription(field)).toBe("Choose an account.");
});

test("a checkbox changes with the space bar", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <Checkbox isSelected={false} onChange={onChange}>
      Show paid invoices
    </Checkbox>,
  );
  await user.tab();
  await user.keyboard(" ");
  expect(onChange).toHaveBeenCalledWith(true);
});

test("a select opens and picks by keyboard", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <SelectField
      label="Terms"
      options={[
        { id: "14", label: "14 days" },
        { id: "30", label: "30 days" },
      ]}
      value="14"
      onChange={onChange}
    />,
  );
  await user.tab();
  await user.keyboard("{Enter}{ArrowDown}{Enter}");
  expect(onChange).toHaveBeenCalledWith("30");
});

const AccountSearch = ({ onChange }: { onChange: (id: string) => void }) => {
  const [account, setAccount] = useState<string | null>(null);
  return (
    <SearchSelectField
      label="Account"
      options={ACCOUNTS}
      value={account}
      onChange={(id) => {
        setAccount(id);
        onChange(id ?? "none");
      }}
    />
  );
};

test("an account is found by name or number", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<AccountSearch onChange={onChange} />);
  const search = screen.getByRole("combobox", { name: "Account" });
  await user.type(search, "insur");
  expect(
    screen.getAllByRole("option").map((option) => option.textContent),
  ).toEqual(["6400 Insurance"]);
  await user.keyboard("{ArrowDown}{Enter}");
  expect(onChange).toHaveBeenLastCalledWith("insurance");
  await user.clear(search);
  await user.type(search, "2100{ArrowDown}{Enter}");
  expect(onChange).toHaveBeenLastCalledWith("accrued");
});

test("a search with no result says so", async () => {
  const user = userEvent.setup();
  render(<AccountSearch onChange={vi.fn()} />);
  await user.type(screen.getByRole("combobox", { name: "Account" }), "zzz");
  expect(screen.getByRole("listbox").textContent).toBe("Nothing matches");
});

test("a date is typed or picked from the calendar", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <I18nProvider locale="en-GB">
      <DateField
        label="Payment date"
        value={new CalendarDate(2026, 12, 4)}
        onChange={onChange}
      />
    </I18nProvider>,
  );
  await user.click(screen.getByRole("spinbutton", { name: /^day/ }));
  await user.keyboard("18");
  expect(String(onChange.mock.lastCall?.[0])).toBe("2026-12-18");
  await user.click(screen.getByRole("button", { name: /calendar/i }));
  const calendar = within(screen.getByRole("dialog"));
  await user.click(calendar.getByRole("button", { name: /21 December 2026/ }));
  expect(String(onChange.mock.lastCall?.[0])).toBe("2026-12-21");
});

test("every field is accessible", async () => {
  const { container } = render(
    <>
      <TextField label="Name" value="" onChange={vi.fn()} error="Enter it." />
      <Checkbox label="Select" isSelected onChange={vi.fn()} />
      <SelectField
        label="Kind"
        options={ACCOUNTS}
        value={null}
        onChange={vi.fn()}
      />
      <AccountSearch onChange={vi.fn()} />
      <DateField label="Date" value={null} onChange={vi.fn()} help="Today" />
    </>,
  );
  expect(await findAccessibilityProblems(container)).toEqual([]);
});
