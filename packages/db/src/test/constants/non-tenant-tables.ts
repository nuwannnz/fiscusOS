export type NonTenantTable = { table: string; reason: string };

// Schema-qualified names. The product owner reviews every addition.
export const NON_TENANT_TABLES: readonly NonTenantTable[] = [
  {
    table: "drizzle.__drizzle_migrations",
    reason: "Drizzle's migration history. It holds no organisation data.",
  },
  {
    table: "public.platform_users",
    reason:
      "People who operate the deployment. They belong to no organisation, and only the platform role can read them.",
  },
  {
    table: "public.platform_sessions",
    reason:
      "Sign-ins of platform users, who belong to no organisation. Only the platform role can add them.",
  },
];
