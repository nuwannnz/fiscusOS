export const DIFFERENT_POLICY =
  "public.invoice: the tenant_isolation policy differs from the one protect_tenant_table() creates. Drop it and create it the same way.";

export const OWNER_VIEW =
  "public.report: the view does not set security_invoker, so it reads with its owner's permissions. Create it WITH (security_invoker = true).";
