import type { Change } from "./offline-queue";

/** Sends one shopping-list tick to the server; throws when it should be tried again later. */
export async function sendChange(change: Change): Promise<"ok" | "rejected"> {
  const response = await fetch("/api/items/status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(change),
    credentials: "same-origin",
  });
  if (response.status === 204) return "ok";
  // 409: the item changed on another device since the tick; the list is refreshed to show it as it is.
  if (response.status === 400 || response.status === 404 || response.status === 409) return "rejected";
  throw new Error(`Not sent (${response.status})`);
}
