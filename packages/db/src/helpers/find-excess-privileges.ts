import type pg from "pg";

export const findExcessPrivileges = async (
  client: pg.ClientBase,
  role: string,
  query: string,
): Promise<string[]> => {
  const { rows } = await client.query(query, [role]);
  return Object.entries(rows[0] ?? {})
    .filter(([, held]) => held)
    .map(([privilege]) => privilege);
};
