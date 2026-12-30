import { once } from "node:events";
import { createServer } from "node:net";

export async function occupyPort() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  return { port: String(server.address().port), server };
}

export async function findFreePort() {
  const { port, server } = await occupyPort();
  await once(server.close(), "close");
  return port;
}
