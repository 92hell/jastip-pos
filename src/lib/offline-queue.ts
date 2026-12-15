/**
 * Shopping-list ticks made without signal (abroad, in a mall basement), kept on the phone until
 * they can be sent. One entry per item: ticking it again replaces the earlier change. Stored in
 * localStorage, so closing the app loses nothing; cleared on sign-out.
 */
type TickStatus = "requested" | "bought" | "sold_out";
/**
 * `from`: what the list showed before she first ticked the item, i.e. what the server had. The
 * server applies the change only if the item still has that status (otherwise 409, dropped).
 * Changes queued by older versions of the app have none and are applied as before.
 */
export type Change = { orderId: number; itemId: number; status: TickStatus; from?: TickStatus };
export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;
/** "ok": saved; "rejected": the server refused it for good (do not retry); throws: try again later. */
export type Send = (change: Change) => Promise<"ok" | "rejected">;

const KEY = "jastip-pending";

export class OfflineQueue {
  constructor(private readonly store: KeyValueStore) {}

  pending(): Change[] {
    try {
      const value = JSON.parse(this.store.getItem(KEY) ?? "[]");
      return Array.isArray(value) ? value.filter(isChange) : [];
    } catch {
      return [];
    }
  }

  statusOf(itemId: number): Change["status"] | undefined {
    return this.pending().find((c) => c.itemId === itemId)?.status;
  }

  add(change: Change) {
    const earlier = this.pending().find((c) => c.itemId === change.itemId);
    // Ticked again before it was sent: the server still has the status from before the first tick.
    const next = earlier ? { ...change, from: earlier.from } : change;
    if (next.from === undefined) delete next.from;
    this.save([...this.pending().filter((c) => c.itemId !== change.itemId), next]);
  }

  clear() {
    this.store.removeItem(KEY);
  }

  /**
   * Sends what is waiting, oldest first. Afterwards only what reached the server (sent or refused)
   * is removed; a failed change stays, and a tick made while sending is kept even for the same item.
   */
  async flush(send: Send) {
    let sent = 0;
    let dropped = 0;
    let failed = 0;
    const done: Change[] = [];
    for (const change of this.pending()) {
      try {
        if ((await send(change)) === "ok") sent++;
        else dropped++;
        done.push(change);
      } catch {
        failed++;
      }
    }
    const same = (a: Change, b: Change) => a.itemId === b.itemId && a.status === b.status && a.orderId === b.orderId;
    this.save(this.pending().filter((c) => !done.some((d) => same(c, d))));
    return { sent, failed, dropped };
  }

  private save(changes: Change[]) {
    if (changes.length === 0) this.store.removeItem(KEY);
    else this.store.setItem(KEY, JSON.stringify(changes));
  }
}

function isChange(value: unknown): value is Change {
  const c = value as Change;
  const statuses = ["requested", "bought", "sold_out"];
  return Boolean(c) && Number.isSafeInteger(c.orderId) && Number.isSafeInteger(c.itemId) && statuses.includes(c.status)
    && (c.from === undefined || statuses.includes(c.from));
}
