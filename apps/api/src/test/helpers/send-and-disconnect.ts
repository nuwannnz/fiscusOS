import { once } from "node:events";
import { connect } from "node:net";

export const sendAndDisconnect = async (url: string, text: string) => {
  const { hostname, port } = new URL(url);
  const socket = connect(Number(port), hostname);
  await once(socket, "connect");
  await new Promise((resolve) => socket.write(text, resolve));
  await once(socket.destroy(), "close");
};
