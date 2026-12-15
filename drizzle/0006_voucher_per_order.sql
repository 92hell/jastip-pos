ALTER TABLE "orders" ADD COLUMN "voucher_amount" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Existing orders keep the voucher they have now: the amount actually taken off at their last pricing.
-- No total changes when this runs.
UPDATE "orders" SET "voucher_amount" = "voucher" WHERE "voucher_applied";
