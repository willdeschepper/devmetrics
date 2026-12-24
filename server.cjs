// Private single-user production entry point for Railway.
const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const next = require("next");

const port = Number(process.env.PORT || 3000);
const hostname = "0.0.0.0";
const username = process.env.DASHBOARD_USER || "admin";
const password = process.env.DASHBOARD_PASSWORD || "";
const configured = password.length >= 20 && !username.includes(":");
const digest = (value) => crypto.createHash("sha256").update(value).digest();
const expected = digest("Basic " + Buffer.from(username + ":" + password, "utf8").toString("base64"));

function respond(res, status, message, challenge = false) {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...(challenge ? {"WWW-Authenticate": 'Basic realm="DevMetrics", charset="UTF-8"'} : {}),
  });
  res.end(message);
}

async function main() {
  fs.mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  const app = next({ dev: false, hostname, port });
  await app.prepare();
  const handle = app.getRequestHandler();

  const server = http.createServer(async (req, res) => {
    // Health probe exposes no application or repository data.
    if (req.method === "GET" && req.url === "/healthz") {
      return respond(res, 200, "OK");
    }
    // Fail closed until an administrator sets a strong password.
    if (!configured) return respond(res, 503, "Dashboard credentials are not configured.");
    const auth = req.headers.authorization || "";
    if (!crypto.timingSafeEqual(digest(auth), expected)) {
      return respond(res, 401, "Authentication required.", true);
    }

    // Protect state-changing endpoints from browser cross-origin requests.
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method || "")) {
      const origin = req.headers.origin;
      try {
        if (!origin || new URL(origin).host !== req.headers.host ||
            req.headers["sec-fetch-site"] === "cross-site") {
          return respond(res, 403, "Cross-origin request rejected.");
        }
      } catch {
        return respond(res, 403, "Invalid origin.");
      }
    }

    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    try {
      await handle(req, res);
    } catch (error) {
      console.error("Request failed:", error?.name || "Error");
      if (!res.headersSent) respond(res, 500, "Internal server error.");
      else res.end();
    }
  });
  server.listen(port, hostname, () => console.log("DevMetrics listening on port " + port));
}
main().catch((error) => {
  console.error("Failed to start DevMetrics:", error);
  process.exit(1);
});
