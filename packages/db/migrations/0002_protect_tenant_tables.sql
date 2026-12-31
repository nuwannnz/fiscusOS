CREATE FUNCTION public.current_org_id() RETURNS uuid
LANGUAGE sql STABLE
-- A finished transaction leaves the setting as an empty string, not unset.
RETURN nullif(current_setting('fiscus.org_id', true), '')::uuid;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.current_org_id() TO fiscus_application;
--> statement-breakpoint
CREATE FUNCTION public.protect_tenant_table(tenant_table regclass) RETURNS void
LANGUAGE plpgsql
-- With this path a regclass prints qualified and quoted, ready for %s.
SET search_path = pg_catalog
AS $$
BEGIN
  EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', tenant_table);
  EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', tenant_table);
  EXECUTE format(
    'CREATE POLICY tenant_isolation ON %s FOR ALL TO fiscus_application '
    'USING (org_id = public.current_org_id()) '
    'WITH CHECK (org_id = public.current_org_id())',
    tenant_table
  );
END
$$;
