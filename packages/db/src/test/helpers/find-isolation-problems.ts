import type pg from "pg";
import {
  FOREIGN_KEYS_QUERY,
  RELATIONS_QUERY,
} from "../constants/isolation-queries.js";
import type { NonTenantTable } from "../constants/non-tenant-tables.js";
import {
  describeRelationProblems,
  type Relation,
} from "./describe-relation-problems.js";

type ForeignKey = {
  name: string;
  table: string;
  referenced: string;
  matchesOrganisation: boolean;
};

export const findIsolationProblems = async (
  client: pg.ClientBase,
  nonTenantTables: readonly NonTenantTable[],
): Promise<string[]> => {
  // Makes Postgres print policy expressions with their schema names.
  await client.query("SET search_path = pg_catalog");
  const { rows: relations } = await client.query<Relation>(RELATIONS_QUERY);
  const { rows: foreignKeys } =
    await client.query<ForeignKey>(FOREIGN_KEYS_QUERY);

  const listed = new Set(nonTenantTables.map(({ table }) => table));
  const tables = new Set(
    relations.filter(({ kind }) => kind !== "v").map(({ name }) => name),
  );

  const relationProblems = relations.flatMap((relation) =>
    describeRelationProblems(relation, listed.has(relation.name)),
  );
  const foreignKeyProblems = foreignKeys
    .filter(
      ({ table, referenced, matchesOrganisation }) =>
        !listed.has(table) && !listed.has(referenced) && !matchesOrganisation,
    )
    .map(
      ({ table, name, referenced }) =>
        `${table}: foreign key ${name} to ${referenced} does not match org_id to org_id. Put org_id in the same position on both sides of the key.`,
    );
  const listProblems = nonTenantTables.flatMap(({ table, reason }) => [
    ...(tables.has(table)
      ? []
      : [
          `${table}: is in non-tenant-tables.ts, but no such table exists. Remove the entry or correct its name.`,
        ]),
    ...(reason.trim()
      ? []
      : [
          `${table}: has no reason in non-tenant-tables.ts. Say why it is not a tenant table.`,
        ]),
  ]);

  return [...relationProblems, ...foreignKeyProblems, ...listProblems];
};
