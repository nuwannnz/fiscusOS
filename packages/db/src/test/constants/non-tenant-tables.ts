export type NonTenantTable = { table: string; reason: string };

// Schema-qualified names. The product owner reviews every addition.
export const NON_TENANT_TABLES: readonly NonTenantTable[] = [
  {
    table: "drizzle.__drizzle_migrations",
    reason: "Drizzle's migration history. It holds no organisation data.",
  },
];
