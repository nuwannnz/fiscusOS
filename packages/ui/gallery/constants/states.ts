/** One example of each state that a field can be in. */
export const FIELD_STATES = [
  { name: "Empty", props: {} },
  { name: "With help", props: { help: "Shown on every invoice" } },
  { name: "With an error", props: { error: "Choose or enter a value." } },
  { name: "Disabled", props: { isDisabled: true } },
] as const;

export const TEXT_FIELDS = [
  { label: "Business name", value: "Harbour Studio" },
  { label: "Read only", value: "INV-1042", isReadOnly: true },
  { label: "Required", value: "", isRequired: true },
  { label: "Amount", value: "3,280.00", isAmount: true },
  { label: "Password", value: "not-a-real-one", type: "password" },
  {
    label: "Password with an error",
    value: "short",
    type: "password",
    error: "Use at least 12 characters.",
  },
] as const;

export const ENTRY_COLUMNS = [
  { id: "description", title: "Description", kind: "text" },
  { id: "debit", title: "Debit", kind: "amount", width: "30%" },
] as const;

export const ENTRY_LINES = [
  { id: "valid", values: { description: "Photographer", debit: "1,800.00" } },
  {
    id: "invalid",
    values: { description: "Printing", debit: "12x" },
    errors: { debit: "Use digits, such as 12.00." },
  },
] as const;

export const MENU_ITEMS = [
  { id: "duplicate", label: "Duplicate", icon: "add" },
  { id: "history", label: "See history", icon: "journals", href: "#states" },
  { id: "send", label: "Send", isDisabled: true },
  { id: "reverse", label: "Reverse entry", isDanger: true },
] as const;
