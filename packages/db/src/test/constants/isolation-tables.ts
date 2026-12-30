export const CREATE_INVOICE = `
  CREATE TABLE public.invoice (org_id uuid NOT NULL, id uuid PRIMARY KEY);
  SELECT public.protect_tenant_table('public.invoice');`;

export const CREATE_ACCOUNT = `
  CREATE TABLE public.account (
    org_id uuid NOT NULL,
    id uuid PRIMARY KEY,
    UNIQUE (id, org_id)
  );
  SELECT public.protect_tenant_table('public.account');`;

export const CREATE_CURRENCY =
  "CREATE TABLE public.currency (code text PRIMARY KEY);";

export const CREATE_REPORT = `
  CREATE MATERIALIZED VIEW public.report AS SELECT id FROM public.invoice;`;

export const DROP_TENANT_POLICY =
  "DROP POLICY tenant_isolation ON public.invoice;";
