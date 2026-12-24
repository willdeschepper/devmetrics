// Fail-closed production entry point: authenticate every dashboard/API request.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const next = require("next");

const port = Number(process.env.PORT || 3000);
const hostname = "0.0.0.0";
const sessionCookie = "__Secure-authjs.session-token";

function configuration() {
  try {
    const url = new URL(process.env.AUTH_URL || "");
    if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash || url.username || url.password) return null;
    const secret = process.env.AUTH_SECRET || "";
    const allowed = process.env.ALLOWED_GITHUB_USER_ID || "";
    if (secret.length < 32 || !/^\d+$/.test(allowed) ||
        !process.env.AUTH_GITHUB_ID || !process.env.AUTH_GITHUB_SECRET) return null;
    return { origin: url.origin, secret, allowed };
  } catch {
    return null;
  }
}

function respond(res, status, message, headers = {}) {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  res.end(message);
}

const publicAuthPaths = new Set([
  "/api/auth/signin", "/api/auth/signin/github",
  "/api/auth/callback/github", "/api/auth/csrf",
  "/api/auth/providers", "/api/auth/session",
  "/api/auth/signout", "/api/auth/error",
]);

async function main() {
  fs.mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  const { getToken } = await import("next-auth/jwt");
  const app = next({ dev: false, hostname, port });
  await app.prepare();
  const handle = app.getRequestHandler();

  const server = http.createServer(async (req, res) => {
    try {
      if (req.method === "GET" && req.url === "/healthz") return respond(res, 200, "OK");
      const config = configuration();
      if (!config) return respond(res, 503, "GitHub OAuth is not configured. Set the required Railway variables.");
      const raw = req.url || "/";
      // Reject ambiguous path syntax; do not let a public route escape the guard.
      const pathname = raw.split("?")[0];
      if (!pathname.startsWith("/") || pathname.startsWith("//") ||
          /[\\%]/.test(pathname) || pathname.split("/").some(p => p === "." || p === "..")) {
        return respond(res, 400, "Invalid request path.");
      }
      // Never trust client-supplied Next.js internal routing headers.
      for (const h of Object.keys(req.headers)) {
        if (h.startsWith("x-middleware-") || h.startsWith("x-nextjs-") || h === "x-matched-path" || h === "x-invoke-path" || h === "x-invoke-query") {
          delete req.headers[h];
        }
      }
      // Use one configured, canonical public origin for OAuth and CSRF.
      if (!["GET", "HEAD"].includes(req.method || "") &&
          (req.headers.origin !== config.origin || req.headers["sec-fetch-site"] === "cross-site")) {
        return respond(res, 403, "Cross-origin request rejected.");
      }

      const isStatic = pathname.startsWith("/_next/static/");
      const isAuth = publicAuthPaths.has(pathname);
      if (isStatic && !["GET", "HEAD"].includes(req.method || "")) return respond(res, 405, "Method not allowed.");
      if (!isStatic && !isAuth) {
        const headers = new Headers();
        if (req.headers.cookie) headers.set("cookie", req.headers.cookie);
        const token = await getToken({
          req: { headers },
          secret: config.secret,
          secureCookie: true,
          cookieName: sessionCookie,
          salt: sessionCookie,
        });
        const allowed = token?.githubId === config.allowed;
        if (!allowed && pathname !== "/login") {
          if (pathname.startsWith("/api/")) return respond(res, 401, "Authentication required.");
          return respond(res, 303, "", { Location: "/login" });
        }
        if (allowed && pathname === "/login") return respond(res, 303, "", { Location: "/" });
      }
      if (!isStatic) res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("Referrer-Policy", "no-referrer");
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
  console.error("Failed to start DevMetrics:", error?.name || "Error");
  process.exit(1);
});
