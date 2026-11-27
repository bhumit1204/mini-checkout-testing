"use strict";
// Small local-only static server; no API, database, or external services.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const files = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
  "/script.js": ["script.js", "text/javascript; charset=utf-8"]
};
const server = http.createServer((request, response) => {
  const pathname = new URL(request.url, "http://127.0.0.1").pathname;
  const item = files[pathname];
  if (!item || (request.method !== "GET" && request.method !== "HEAD")) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }
  const [filename, contentType] = item;
  const content = fs.readFileSync(path.join(ROOT, filename));
  response.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": content.length,
    "Cache-Control": "no-store"
  });
  response.end(request.method === "HEAD" ? undefined : content);
});
server.listen(PORT, "127.0.0.1", () => {
  console.log(`LUMEN Checkout: http://127.0.0.1:${PORT}`);
});
