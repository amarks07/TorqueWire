import "server-only";
import { timingSafeEqual } from "node:crypto";

/**
 * Checks the request's "Authorization: Bearer <token>" header against the
 * ADMIN_TOKEN environment variable. Returns an error Response, or null when allowed.
 */
export function requireAdmin(request: Request): Response | null {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) {
    return Response.json({ error: "Publishing is off: set ADMIN_TOKEN on the server." }, { status: 503 });
  }
  const given = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "")?.[1]?.trim() ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return Response.json({ error: "Wrong or missing token." }, { status: 401 });
  }
  return null;
}
