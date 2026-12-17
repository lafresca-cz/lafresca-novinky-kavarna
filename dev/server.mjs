// Local preview without Netlify: static files + the API with a file-based Blobs store in dev/data.
// Run: ADMIN_PASSWORD=<test password> npm run dev
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { BlobsServer } from "@netlify/blobs/server";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT || 8790);
const blobs = new BlobsServer({ directory: join(root, "dev/data"), token: "dev" });
const { port: bp } = await blobs.start();
const edgeURL = `http://localhost:${bp}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL, uncachedEdgeURL: edgeURL, token: "dev", siteID: "dev" })).toString("base64");
const { default: api } = await import("../netlify/functions/api.mjs");

const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
createServer(async (q, s) => {
  try {
    const url = new URL(q.url, `http://localhost:${port}`);
    if (/^\/(api|foto)\//.test(url.pathname)) {
      const chunks = []; for await (const c of q) chunks.push(c);
      const r = await api(new Request(url, { method: q.method, headers: q.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
      s.writeHead(r.status, Object.fromEntries(r.headers));
      return s.end(Buffer.from(await r.arrayBuffer()));
    }
    let p = normalize(decodeURIComponent(url.pathname));
    if (/^\/(nhq|shq)\/?$/.test(p)) p = "/"; // same rewrite as in netlify.toml
    if (p.endsWith("/")) p += "index.html";
    const data = await readFile(join(root, "public", p));
    s.writeHead(200, { "Content-Type": types[extname(p)] || "application/octet-stream", "Cache-Control": "no-store" });
    s.end(data);
  } catch (e) {
    if (e.code !== "ENOENT" && e.code !== "EISDIR") console.error(e);
    s.writeHead(e.code ? 404 : 500); s.end(String(e.code || e));
  }
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
