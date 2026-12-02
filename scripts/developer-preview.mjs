import {execFileSync} from "node:child_process";
import {once} from "node:events";
import {existsSync} from "node:fs";
import {readdir, readFile} from "node:fs/promises";
import {createServer} from "node:http";
import {extname, join, relative, resolve, sep} from "node:path";
import {fileURLToPath} from "node:url";
import {parseArgs} from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
};

export async function createPreviewServer(directory) {
  // Snapshot only staged regular files. Request paths are lookup keys and never reach the filesystem.
  const routes = new Map();
  for (const entry of await readdir(directory, {recursive: true, withFileTypes: true})) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const route = "/" + relative(directory, path).split(sep).join("/");
    const file = {body: await readFile(path), type: types[extname(path)] ?? "application/octet-stream"};
    routes.set(route, file);
    if (entry.name === "index.html") routes.set(route.slice(0, -entry.name.length), file);
  }

  return createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, {Allow: "GET, HEAD"}).end();
      return;
    }
    const route = request.url.split("?", 1)[0];
    const file = routes.get(route);
    if (!file) {
      if (routes.has(route + "/")) {
        response.writeHead(308, {Location: route + "/" + request.url.slice(route.length)}).end();
      } else {
        response.writeHead(404).end();
      }
      return;
    }
    response.writeHead(200, {"Content-Type": file.type, "Content-Length": file.body.length, "Cache-Control": "no-store"});
    response.end(request.method === "HEAD" ? undefined : file.body);
  });
}

async function main() {
  const {values} = parseArgs({options: {port: {type: "string", default: process.env.PORT ?? "8080"}}});
  if (!/^\d+$/.test(values.port) || Number(values.port) > 65535) {
    throw new Error("Use an integer port from 0 to 65535. Port 0 picks a free port.");
  }
  const commandOptions = {cwd: root, stdio: "inherit"};
  if (!existsSync(join(root, "node_modules"))) {
    const npm = process.env.npm_execpath;
    if (!npm) throw new Error("Run npm run dev to install this checkout's dependencies.");
    execFileSync(process.execPath, [npm, "ci", "--include=dev", "--no-audit", "--no-fund"], commandOptions);
  }
  execFileSync(process.execPath, ["scripts/stage-pages.mjs"], commandOptions);
  const server = await createPreviewServer(join(root, "dist", "web"));
  server.listen(Number(values.port), "127.0.0.1");
  await once(server, "listening");
  const stop = () => server.close();
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  console.log(`Open Showdown at http://127.0.0.1:${server.address().port}/  (Ctrl+C to stop)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error.message);
    if (error.code === "EADDRINUSE") console.error("Choose another port with npm run dev -- --port 0.");
    process.exitCode = 1;
  });
}
