// Test stand-in for Chrome, used by receipts.test.mjs. It is not a worker file, so it is not part of the
// worker digest. It prints a DevTools address the way Chrome does and accepts the worker's WebSocket.
// When the first DevTools command arrives, it exits without replying. Before probe.mjs settled requests
// on a closed socket, that left the probe's await with nothing to settle it. Node reports that state as
// exit 13 for a top-level await, which both native Crew replacement runs hit at night-watch-crew.mjs:156.
import {createHash} from "node:crypto";
import {createServer} from "node:http";

if (process.argv.includes("--version")) {
  console.log("Stub Chrome (exits on the first DevTools command)");
  process.exit(0);
}
setTimeout(() => process.exit(2), 30000); // a broken test must not leave this process running
const server = createServer();
server.on("upgrade", (request, socket) => {
  const accept = createHash("sha1").update(`${request.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  socket.once("data", () => process.exit(1));
});
server.listen(0, "127.0.0.1", () => process.stderr.write(`DevTools listening on ws://127.0.0.1:${server.address().port}/devtools/browser/stub\n`));
