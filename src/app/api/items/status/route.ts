import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/auth/current-user";
import { validateSession } from "@/lib/auth/sessions";
import { getDb } from "@/lib/db";
import { applyShoppingTick } from "@/lib/orders";

const STATUSES = ["requested", "bought", "sold_out"] as const;

/**
 * Shopping-list ticks sent by the app, also ones queued while offline (src/lib/offline-queue.ts).
 * Unlike Server Actions this endpoint gets no automatic CSRF check, so the request must come from
 * the app's own pages (Origin equals Host) and carry a valid session.
 *   204 saved · 401 signed out (kept, sent after signing in) · 403 other site · 400/404 refused for good
 *   409 the item changed since the tick was made (on another device): dropped, the list shows it as it is now
 */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host || originHost(origin) !== host) return new Response(null, { status: 403 });

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !(await validateSession(getDb(), token))) return new Response(null, { status: 401 });

  let body: { orderId?: unknown; itemId?: unknown; status?: unknown; from?: unknown };
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const { orderId, itemId, status, from } = body;
  if (
    !Number.isSafeInteger(orderId) || !Number.isSafeInteger(itemId) || !STATUSES.includes(status as (typeof STATUSES)[number])
    || (from !== undefined && !STATUSES.includes(from as (typeof STATUSES)[number]))
  ) {
    return new Response(null, { status: 400 });
  }
  const result = await applyShoppingTick(getDb(), orderId as number, itemId as number, status as (typeof STATUSES)[number], from as (typeof STATUSES)[number] | undefined);
  return new Response(null, { status: result === "ok" ? 204 : result === "conflict" ? 409 : 404 });
}

/** The host of an Origin header; null for "null" (sandboxed pages, some privacy settings) or anything unparsable. */
function originHost(origin: string) {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}
