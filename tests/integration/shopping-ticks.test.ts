import { beforeEach, describe, expect, it, vi } from "vitest";
import { ensureOwner } from "@/lib/auth/accounts";
import { createSession } from "@/lib/auth/sessions";
import { createClient } from "@/lib/clients";
import { createOrder, getOrder, setItemStatus } from "@/lib/orders";
import { db } from "./setup";

// The route reads the session cookie through next/headers; outside a request it is given here.
let token = "";
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (token ? { value: token } : undefined) }) }));
const { POST } = await import("@/app/api/items/status/route");

const tick = (body: unknown, origin: string | null = "http://localhost:3000") =>
  POST(new Request("http://localhost:3000/api/items/status", {
    method: "POST",
    headers: { "content-type": "application/json", host: "localhost:3000", ...(origin === null ? {} : { origin }) },
    body: JSON.stringify(body),
  }));

async function orderWithTas() {
  const c = await createClient(db, { name: "Siti", whatsapp: "", address: "", notes: "", isReseller: false });
  if (!c.ok) throw new Error("client");
  const r = await createOrder(db, {
    clientId: c.id, note: "", bundles: [], discount: "", applyVoucher: false, shipping: "",
    items: [{ name: "Tas", store: "Coach", quantity: 1, unitPrice: "100rb", feeMode: "per_item", feeAmount: "10rb", feePercent: "", bundle: "" }],
  }, null);
  if (!r.ok) throw new Error("order");
  const [tas] = (await getOrder(db, r.id))!.items;
  return { orderId: r.id, itemId: tas.id };
}

beforeEach(async () => {
  const owner = await ensureOwner(db, { username: "laili", password: "a-long-owner-password", displayName: "Laili" });
  token = (await createSession(db, owner.id)).token;
});

describe("Shopping-list ticks sent later", () => {
  it("are applied when the item is still as it was on the list", async () => {
    const { orderId, itemId } = await orderWithTas();
    expect((await tick({ orderId, itemId, status: "bought", from: "requested" })).status).toBe(204);
    expect((await getOrder(db, orderId))!.items[0].status).toBe("bought");
  });

  it("do not undo what happened since on another device: 409, and the item keeps its newer status", async () => {
    const { orderId, itemId } = await orderWithTas();
    // Offline in the mall she ticks "bought"; meanwhile the item has arrived and been packed on the computer.
    await setItemStatus(db, orderId, itemId, "arrived");
    await setItemStatus(db, orderId, itemId, "packed");

    expect((await tick({ orderId, itemId, status: "bought", from: "requested" })).status).toBe(409);
    expect((await getOrder(db, orderId))!.items[0].status).toBe("packed");
  });

  it("that are already in effect are fine (sent twice, or done on both devices)", async () => {
    const { orderId, itemId } = await orderWithTas();
    await setItemStatus(db, orderId, itemId, "bought");
    expect((await tick({ orderId, itemId, status: "bought", from: "requested" })).status).toBe(204);
  });

  it("queued before this check existed (no 'from') are applied as before", async () => {
    const { orderId, itemId } = await orderWithTas();
    expect((await tick({ orderId, itemId, status: "sold_out" })).status).toBe(204);
    expect((await getOrder(db, orderId))!.items[0].status).toBe("sold_out");
  });

  it("refuse a 'from' that is not a status", async () => {
    const { orderId, itemId } = await orderWithTas();
    expect((await tick({ orderId, itemId, status: "bought", from: "lost" })).status).toBe(400);
  });

  it("from another site, or with an origin of 'null' (sandboxed page, privacy settings), are refused with 403, not a server error", async () => {
    const { orderId, itemId } = await orderWithTas();
    expect((await tick({ orderId, itemId, status: "bought" }, "https://evil.example")).status).toBe(403);
    expect((await tick({ orderId, itemId, status: "bought" }, "null")).status).toBe(403);
    expect((await tick({ orderId, itemId, status: "bought" }, null)).status).toBe(403);
    expect((await getOrder(db, orderId))!.items[0].status).toBe("requested");
  });
});
