ALTER TABLE "orders" ADD COLUMN "voucher_amount" bigint;--> statement-breakpoint
-- Existing orders keep the voucher they have now: the amount actually taken off at their last pricing,
-- but only where it was taken off in full. Where it was capped (it would have taken the total below
-- zero, e.g. every item sold out) the full amount is unknown: those stay null and are priced with the
-- setting at their next change, as before. No total changes when this runs.
UPDATE "orders" SET "voucher_amount" = "voucher"
  WHERE "voucher_applied" AND "items_total" + "fees_total" - "discount" - "voucher" > 0;
