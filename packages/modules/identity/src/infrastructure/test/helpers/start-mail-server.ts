import { once } from "node:events";
import { type AddressInfo, createServer } from "node:net";
import { createInterface } from "node:readline";
import { onTestFinished } from "vitest";

/** A mail server without encryption that keeps what it is sent, for one test. */
export const startMailServer = async ({ receiverReply = "250 OK" } = {}) => {
  const received: string[] = [];
  const server = createServer((socket) => {
    let isMessage = false;
    const reply = (text: string) => socket.write(`${text}\r\n`);
    socket.on("error", () => {});
    reply("220 ready");
    createInterface({ input: socket }).on("line", (line) => {
      received.push(line);
      if (isMessage) {
        isMessage = line !== ".";
        if (!isMessage) reply("250 OK");
      } else if (line.startsWith("RCPT")) {
        reply(receiverReply);
      } else if (line === "DATA") {
        isMessage = true;
        reply("354 go on");
      } else {
        reply(line === "QUIT" ? "221 bye" : "250 OK");
      }
    });
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  onTestFinished(() => {
    server.close();
  });
  const { port } = server.address() as AddressInfo;
  return { url: new URL(`smtp://127.0.0.1:${port}`), received };
};
