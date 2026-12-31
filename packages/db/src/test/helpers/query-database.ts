import { withClient } from "../../helpers/with-client.js";

export const queryDatabase = (connectionUrl: string, sql: string) =>
  withClient(connectionUrl, async (client) => (await client.query(sql)).rows);
