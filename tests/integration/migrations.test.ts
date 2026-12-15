import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { describe, expect, inject, it } from "vitest";

/**
 * Migrations run on her live database at every start. These start from the database as it was
 * before a migration, with data in it, and check what the migration does to that data.
 */
async function databaseAt(lastTag: string) {
  const name = `migrate_${Date.now().toString(36)}`;
  const admin = new Pool({ connectionString: inject("databaseUrl") });
  await admin.query(`CREATE DATABASE ${name}`);
  const url = new URL(inject("databaseUrl"));
  url.pathname = `/${name}`;
  const pool = new Pool({ connectionString: url.toString() });

  // The migrations folder as it was up to lastTag.
  const folder = mkdtempSync(path.join(tmpdir(), "migrations-"));
  cpSync("drizzle", folder, { recursive: true });
  const journalPath = path.join(folder, "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8"));
  const upTo = journal.entries.findIndex((e: { tag: string }) => e.tag === lastTag);
  journal.entries = journal.entries.slice(0, upTo + 1);
  writeFileSync(journalPath, JSON.stringify(journal));
  await migrate(drizzle(pool), { migrationsFolder: folder });

  return {
    pool,
    toLatest: () => migrate(drizzle(pool), { migrationsFolder: "drizzle" }),
    async drop() {
      await pool.end();
      await admin.query(`DROP DATABASE ${name}`);
      await admin.end();
      rmSync(folder, { recursive: true, force: true });
    },
  };
}

describe("Migration 0006 (voucher kept per order)", () => {
  it("gives existing orders the voucher they already had, so no total changes", async () => {
    const db = await databaseAt("0005_ready_stock");
    try {
      await db.pool.query(`INSERT INTO clients (name) VALUES ('Siti')`);
      await db.pool.query(`
        INSERT INTO orders (number, client_id, voucher_applied, voucher, items_total, fees_total, total) VALUES
          ('TLY-2026-0001', 1, true, 10000, 350000, 25000, 365000),
          ('TLY-2026-0002', 1, false, 0, 100000, 10000, 110000),
          ('TLY-2026-0003', 1, true, 5000, 5000, 0, 0),
          ('TLY-2026-0004', 1, true, 0, 0, 0, 0)`);

      await db.toLatest();

      const { rows } = await db.pool.query(`SELECT number, voucher_applied, voucher, voucher_amount::int, total::int FROM orders ORDER BY number`);
      expect(rows).toEqual([
        { number: "TLY-2026-0001", voucher_applied: true, voucher: "10000", voucher_amount: 10_000, total: 365_000 },
        { number: "TLY-2026-0002", voucher_applied: false, voucher: "0", voucher_amount: null, total: 110_000 },
        // Capped vouchers (the full amount is unknown) stay null and take the setting at the next change.
        { number: "TLY-2026-0003", voucher_applied: true, voucher: "5000", voucher_amount: null, total: 0 },
        { number: "TLY-2026-0004", voucher_applied: true, voucher: "0", voucher_amount: null, total: 0 },
      ]);
    } finally {
      await db.drop();
    }
  });
});
