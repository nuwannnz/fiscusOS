import { once } from "node:events";
import { createServer, type AddressInfo } from "node:net";

export const occupyPort = async () => {
  const server = createServer().listen(0);
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  return { server, port };
};
