// Includes roles it is a member of, because it could SET ROLE to them.
export const PRIVILEGES_QUERY = `
  SELECT bool_or(granted.rolsuper) AS "SUPERUSER",
    bool_or(granted.rolbypassrls) AS "BYPASSRLS",
    bool_or(granted.rolcreaterole) AS "CREATEROLE",
    bool_or(granted.rolcreatedb) AS "CREATEDB",
    bool_or(granted.rolreplication) AS "REPLICATION"
  FROM pg_roles AS role, pg_roles AS granted
  WHERE role.rolname = $1 AND pg_has_role(role.oid, granted.oid, 'MEMBER')`;
