/** Without a limit, a database that accepts but never answers would hang the check. */
export const CHECK_QUERY = { text: "SELECT 1", query_timeout: 5_000 };
