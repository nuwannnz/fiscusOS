import { NON_TENANT_TABLES } from "../constants/non-tenant-tables.js";

export const listing = (
  table: string,
  reason = "Shared by every organisation.",
) => [...NON_TENANT_TABLES, { table, reason }];

export const notEnabled = (table: string) =>
  `${table}: row-level security is not enabled. Call protect_tenant_table() in the migration that creates it.`;

export const notForced = (table: string) =>
  `${table}: row-level security is not forced. Call protect_tenant_table() in the migration that creates it.`;

export const noPolicy = (table: string) =>
  `${table}: has no tenant_isolation policy. Call protect_tenant_table() in the migration that creates it.`;

export const forbidden = (role: string, privilege: string) =>
  `public.invoice: ${role} has the ${privilege} privilege. Revoke it from ${role} and PUBLIC.`;

export const foreignKey = (table: string, name: string, referenced: string) =>
  `${table}: foreign key ${name} to ${referenced} does not match org_id to org_id. Put org_id in the same position on both sides of the key.`;
