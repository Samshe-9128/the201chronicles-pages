// Cellblock 201 — Cloudflare Pages Functions API Router (/api/*)
import { json } from "../../server/db.js";
import { getSession, verifySameOriginCsrf } from "../../server/auth.js";
import { handlePublicRoutes } from "../../server/routes/public.js";
import { handlePublicAuthRoutes, handleAuthenticatedAuthRoutes } from "../../server/routes/auth.js";
import { handleAdminRoutes } from "../../server/routes/admin.js";

export async function onRequest(context) {
  try {
    const { request, env } = context;
    const waitUntil = typeof context.waitUntil === "function" ? context.waitUntil.bind(context) : null;
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/+$/, "");
    const method = request.method.toUpperCase();

    const csrfErr = verifySameOriginCsrf(request);
    if (csrfErr) return json({ ok: false, error: csrfErr.error }, csrfErr.status);

    const publicRes = await handlePublicRoutes({ request, env, url, path, method, waitUntil });
    if (publicRes) return publicRes;

    const authRes = await handlePublicAuthRoutes({ request, env, path, method, waitUntil });
    if (authRes) return authRes;

    // Authenticated Member & Admin Routes
    const sess = await getSession(request, env);
    if (!sess) return json({ ok: false, error: "Unauthorized" }, 401);

    const authedAuthRes = await handleAuthenticatedAuthRoutes({ request, env, path, method, sess });
    if (authedAuthRes) return authedAuthRes;

    const adminRes = await handleAdminRoutes({ request, env, url, path, method, sess, waitUntil });
    if (adminRes) return adminRes;

    return json({ ok: false, error: "Unknown endpoint" }, 404);
  } catch (err) {
    console.error("[cb201-api] Unhandled exception:", err && err.name ? err.name : "Error");
    return json({ ok: false, error: "Internal server error. Please try again shortly." }, 500);
  }
}
