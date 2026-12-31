import { APPLICATION_ROLE, PLATFORM_ROLE } from "../../constants/database.js";

// Postgres reserves the pg_ prefix, so this hides only its own schemas.
const CHECKED_SCHEMAS = `
  namespace.nspname <> 'information_schema'
  AND namespace.nspname !~ '^pg_'`;

const QUALIFIED_NAME = "format('%I.%I', namespace.nspname, relation.relname)";

// An unvalidated NOT NULL constraint sets attnotnull although nulls may exist.
export const RELATIONS_QUERY = `
  SELECT ${QUALIFIED_NAME} AS name,
    relation.relkind AS kind,
    org_id.atttypid::regtype::text AS "orgIdType",
    org_id.attnotnull AND NOT EXISTS (
      SELECT FROM pg_constraint
      WHERE conrelid = relation.oid
        AND contype = 'n'
        AND conkey = ARRAY[org_id.attnum]
        AND NOT convalidated
    ) AS "orgIdRejectsNulls",
    relation.relrowsecurity AS "securityEnabled",
    relation.relforcerowsecurity AS "securityForced",
    (
      SELECT coalesce(json_agg(json_build_object(
        'name', policyname,
        'permissive', permissive,
        'roles', to_jsonb(roles),
        'command', cmd,
        'using', qual,
        'check', with_check
      ) ORDER BY policyname), '[]')
      FROM pg_policies
      WHERE schemaname = namespace.nspname AND tablename = relation.relname
    ) AS policies,
    (
      SELECT coalesce(json_agg(json_build_object(
        'role', role.name,
        'privilege', forbidden.name
      ) ORDER BY role.name, forbidden.position), '[]')
      FROM unnest(ARRAY['${APPLICATION_ROLE}', '${PLATFORM_ROLE}'])
          AS role(name),
        unnest(ARRAY['TRUNCATE', 'REFERENCES', 'TRIGGER'])
          WITH ORDINALITY AS forbidden(name, position)
      WHERE CASE forbidden.name
        WHEN 'REFERENCES'
          THEN has_any_column_privilege(role.name, relation.oid, forbidden.name)
        ELSE has_table_privilege(role.name, relation.oid, forbidden.name)
      END
    ) AS privileges,
    coalesce((
      SELECT option_value::boolean
      FROM pg_options_to_table(relation.reloptions)
      WHERE option_name = 'security_invoker'
    ), false) AS "securityInvoker"
  FROM pg_class AS relation
  JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
  LEFT JOIN pg_attribute AS org_id
    ON org_id.attrelid = relation.oid
    AND org_id.attname = 'org_id'
    AND NOT org_id.attisdropped
  WHERE relation.relkind IN ('r', 'p', 'f', 'v', 'm') AND ${CHECKED_SCHEMAS}
  ORDER BY ${QUALIFIED_NAME} COLLATE "C"`;

export const FOREIGN_KEYS_QUERY = `
  SELECT foreign_key.conname AS name,
    ${QUALIFIED_NAME} AS "table",
    format('%I.%I', target_namespace.nspname, target.relname) AS referenced,
    EXISTS (
      SELECT FROM unnest(foreign_key.conkey, foreign_key.confkey)
        AS pair(source_column, target_column)
      JOIN pg_attribute AS source_attribute
        ON source_attribute.attrelid = foreign_key.conrelid
        AND source_attribute.attnum = pair.source_column
      JOIN pg_attribute AS target_attribute
        ON target_attribute.attrelid = foreign_key.confrelid
        AND target_attribute.attnum = pair.target_column
      WHERE source_attribute.attname = 'org_id'
        AND target_attribute.attname = 'org_id'
    ) AS "matchesOrganisation"
  FROM pg_constraint AS foreign_key
  JOIN pg_class AS relation ON relation.oid = foreign_key.conrelid
  JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
  JOIN pg_class AS target ON target.oid = foreign_key.confrelid
  JOIN pg_namespace AS target_namespace
    ON target_namespace.oid = target.relnamespace
  WHERE foreign_key.contype = 'f' AND ${CHECKED_SCHEMAS}
  ORDER BY ${QUALIFIED_NAME} COLLATE "C", foreign_key.conname`;

// Printed this way only when the search path is pg_catalog.
export const EXPECTED_POLICY = {
  name: "tenant_isolation",
  permissive: "PERMISSIVE",
  roles: [APPLICATION_ROLE],
  command: "ALL",
  using: "(org_id = public.current_org_id())",
  check: "(org_id = public.current_org_id())",
};
