# Proposals for the owner, December 2026

These come from an audit of `main` at `c1491ae`. Each one is checked against the code. **Nothing here is built.** Each needs a decision from you first, because it touches her data, money, hosting or privacy. The fixes that were built are separate pull requests (#13–#25).

Most urgent first.

## 1. There are no backups of her database

**What is true now.** Her shop runs on a free Neon database (`docs/DEPLOY.md`). Nothing in the repository or the deploy steps makes a copy of it. Migrations run on her live database at every start (`src/lib/bootstrap.ts`), so a bad migration or a mistaken setting (see #15, fixed) has nothing to fall back on. Neon's own history on the free plan is short and not a backup you control.

**Options**
| | What it takes | Trade-off |
|---|---|---|
| A. Scheduled `pg_dump` from GitHub Actions to a private place (e.g. an encrypted artifact or a private bucket) | Her `DATABASE_URL` as a GitHub secret, plus somewhere private to keep the files | Automatic and off-site. The database password then lives in one more place, and receipt photos (`payments.proof`) make dumps large. |
| B. An **"Unduh cadangan"** (download backup) button in Settings that exports her data | Code only, no new secrets | Depends on her remembering to press it. Simple, and the file stays with her. |
| C. Both | | Recommended: B now (no new secrets), A once you're happy to store the connection string as a secret. |

**Decide:** which option, and where the copies may live (they contain clients' names, phone numbers and addresses).

## 2. Render deploys `main` even when CI fails

**What is true now.** `render.yaml` has no auto-deploy setting, so both services take the default and redeploy on every push to `main` that isn't filtered by `buildFilter`, whether or not CI passed. A merge that breaks the build or the tests can still reach her shop.

**Proposal.** Make Render deploy only after CI passes on the commit. Render has a per-service setting for this ("auto-deploy after CI checks pass"); in a Blueprint it's a field on each service (believed to be `autoDeployTrigger: checksPass`, replacing the older `autoDeploy`). **This could not be verified from this session:** Render's docs were not reachable from the container. Check the field name and value in Render's Blueprint docs, or set it in the Render dashboard under the service's settings, before relying on it.

**Decide:** whether to make the change, and for which service (her shop at least; the demo could keep deploying straight away).

## 3. Deleting a client keeps their receipt photos (UU PDP)

**What is true now.** Deleting a client who has orders wipes their name, WhatsApp, address and notes but keeps the orders (`deleteClient`, `src/lib/clients.ts`). Their payments keep the **transfer receipt photos** (`payments.proof`). A receipt usually shows the payer's name, bank and account number: personal data that outlives the "delete".

**Options**
- Delete the photos too when a client is anonymised. The amounts, dates and methods stay, so the books still add up.
- Keep them for a fixed period (e.g. the tax-record period), then delete them automatically.
- Keep them, and say so in the shop's privacy wording.

Laili may need the photos for bookkeeping or disputes. **Decide** which.

## 4. Ready-stock profit ignores order discounts and vouchers

**What is true now.** For ready stock sold inside an order, revenue and profit are counted from the line itself, `subtotal + fee` minus cost (`src/lib/stock.ts`, `listStock` and the event summary). An order-level **discount** or **Instagram voucher** is never subtracted, so profit on stock sold in discounted orders is overstated by up to the discount.

**Options**
- Split the order's discount and voucher across its lines in proportion to their value, and count only the stock lines' share.
- Count the whole discount against the stock lines first (conservative).
- Leave it, and label the figure "before discounts".

**Decide** the rule; it's a bookkeeping choice, not a code one.

## 5. Smaller things

- **Service worker cache never pruned.** `public/sw.js` stores every `/_next/static/…` file it sees in `static-v1`. The cache is only cleared when `VERSION` changes, so on her phone it grows with every deploy. Proposal: bump `VERSION` on releases, or keep only the current build's files.
- **Expired sessions are only deleted when used.** `validateSession` deletes an expired session when someone presents it (`src/lib/auth/sessions.ts`), so abandoned ones stay. They're harmless (only a hash is stored), but a delete of expired rows at startup would tidy them.
- **No idempotency key on payments (not verified as a real problem).** The payment button is disabled while saving (`PaymentForm.tsx`), but a request retried after a dropped connection could record the same payment twice. Proposal: a one-time key per form, so a repeat is ignored.
- **An order or client id too large for Postgres causes a 500 instead of a 404** (e.g. `/id/orders/99999999999`: `value … is out of range for type integer`). Pages should treat ids above 2 147 483 647 as not found. The error-pages PR (#21) uses exactly this to show the error page in its test, so that test needs another trigger when this is fixed.
- **A sold-out item the client called off can be brought back and charged again.** It matches "any step can be undone", so it may be intended. PR #16 only blocks this for **swapped** items.
- **`docs/TESTING.md` and the README test counts** should be regenerated (`npm run catalog`) once the open PRs are merged; several add tests.

## 6. Feature ideas

- **Cancel a whole order.** There is no cancel or delete, so an order made by mistake stays in "what clients still owe". It needs a cancelled state that leaves the order out of totals and keeps its history, and a rule for orders that already have payments.
- **Data export from Settings:** orders, payments and clients as CSV for her bookkeeping (overlaps with 1B).
- **"Disimpan pukul …" (saved at …) on offline shopping lists,** so she knows how old a list on the phone is.
- **Per-client credit history:** where each client's credit came from and what it paid, on the client's page.
- **WhatsApp payment reminders:** a ready message for orders with a DP or balance still due, like "Kirim invoice" today.
