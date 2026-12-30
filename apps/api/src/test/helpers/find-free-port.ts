import { once } from "node:events";
import { occupyPort } from "./occupy-port.js";

export const findFreePort = async () => {
  const { server, port } = await occupyPort();
  await once(server.close(), "close");
  return port;
};
