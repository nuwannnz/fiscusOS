export const SECTIONS = [
  { id: "tables", label: "Tables", icon: "sales", href: "#tables" },
  { id: "entry", label: "Entry", icon: "journals", href: "#entry" },
  { id: "forms", label: "Forms", icon: "bills", href: "#forms" },
  { id: "money", label: "Money", icon: "reports", href: "#money" },
  { id: "basics", label: "Basics", icon: "home", href: "#basics" },
  { id: "states", label: "States", icon: "settings", href: "#states" },
] as const;

export const TABS = [
  { id: "components", label: "Components", href: "#tables" },
] as const;

export const INVOICES = [
  {
    id: "1042",
    customer: "Alder & Finch",
    color: "teal",
    due: "03 Jan 2027",
    status: "Part paid",
    tone: "info",
    owed: "3,280.00",
  },
  {
    id: "1041",
    customer: "Orrin Foods",
    color: "amber",
    due: "21 Dec 2026",
    status: "Overdue 9 days",
    tone: "negative",
    owed: "1,150.00",
  },
  {
    id: "1040",
    customer: "Kestrel Cycles",
    color: "coral",
    due: "18 Dec 2026",
    status: "Paid",
    tone: "positive",
    owed: "0.00",
  },
  {
    id: "1039",
    customer: "Mara Textiles",
    color: "pink",
    due: "28 Jan 2027",
    status: "Sent",
    tone: "neutral",
    owed: "6,420.00",
  },
] as const;

export const INVOICE_FILTERS = [
  { id: "all", label: "All", count: 4 },
  { id: "open", label: "Open", count: 3 },
  { id: "paid", label: "Paid", count: 1 },
] as const;

export const ACCOUNTS = [
  { id: "1000", label: "1000 Business bank account" },
  { id: "1200", label: "1200 Customers owe you" },
  { id: "2100", label: "2100 Accrued expenses" },
  { id: "2200", label: "2200 Sales tax to pay" },
  { id: "4000", label: "4000 Design income" },
  { id: "6200", label: "6200 Contractors" },
  { id: "6300", label: "6300 Office supplies" },
  { id: "6400", label: "6400 Insurance" },
] as const;

export const TERMS = [
  { id: "14", label: "14 days" },
  { id: "30", label: "30 days" },
  { id: "60", label: "60 days" },
] as const;

export const JOURNAL_LINES = [
  {
    id: "first",
    values: {
      account: "6200",
      description: "Photographer, not yet billed",
      debit: "1,800.00",
      credit: "",
    },
  },
  {
    id: "second",
    values: {
      account: "2100",
      description: "Photographer, not yet billed",
      debit: "",
      credit: "1,800.00",
    },
  },
] as const;

export const OWED_PARTS = [
  { label: "Overdue", amount: "1,150.00", share: 1150, kind: "overdue" },
  { label: "Due by Sunday", amount: "3,280.00", share: 3280, kind: "main" },
  { label: "Due later", amount: "6,420.00", share: 6420, kind: "later" },
] as const;
