export const APPLIED = "SELECT hash FROM drizzle.__drizzle_migrations";

export const ROLE_ATTRIBUTES = `
  SELECT rolname, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb,
    rolreplication
  FROM pg_roles
  WHERE rolname IN ('fiscus_application', 'fiscus_migration', 'fiscus_platform')
  ORDER BY rolname`;

export const DATABASE_PRIVILEGES =
  "SELECT datacl::text FROM pg_database WHERE datname = current_database()";

export const OWNERS = `
  SELECT pg_get_userbyid(datdba) AS database,
    (SELECT pg_get_userbyid(nspowner) FROM pg_namespace
      WHERE nspname = 'drizzle') AS schema,
    (SELECT tableowner FROM pg_tables
      WHERE tablename = '__drizzle_migrations') AS history
  FROM pg_database WHERE datname = current_database()`;

export const PUBLIC_PRIVILEGES =
  "SELECT nspacl::text FROM pg_namespace WHERE nspname = 'public'";

export const PASSWORD_HASH =
  "SELECT rolpassword FROM pg_authid WHERE rolname LIKE 'fiscus%' ORDER BY rolname";

export const BACKEND_PID = "SELECT pg_backend_pid() AS pid";
