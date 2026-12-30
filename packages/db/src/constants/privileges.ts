// Includes roles it is a member of, because it could SET ROLE to them.
export const PRIVILEGES_QUERY = `
  SELECT bool_or(granted.rolsuper) AS "SUPERUSER",
    bool_or(granted.rolbypassrls) AS "BYPASSRLS",
    bool_or(granted.rolcreaterole) AS "CREATEROLE",
    bool_or(granted.rolcreatedb) AS "CREATEDB",
    bool_or(granted.rolreplication) AS "REPLICATION"
  FROM pg_roles AS role, pg_roles AS granted
  WHERE role.rolname = $1 AND pg_has_role(role.oid, granted.oid, 'MEMBER')`;

// Database 0 holds the objects shared by the whole server.
export const RESTRICTIONS_QUERY = `
  SELECT EXISTS (
      SELECT FROM pg_auth_members WHERE member = role.oid
    ) AS "membership of another role",
    EXISTS (
      SELECT FROM pg_shdepend
      WHERE refclassid = 'pg_authid'::regclass
        AND refobjid = role.oid
        AND deptype = 'o'
        AND dbid IN (
          0,
          (SELECT oid FROM pg_database WHERE datname = current_database())
        )
    ) AS "ownership of a database object"
  FROM pg_roles AS role
  WHERE role.rolname = $1`;
