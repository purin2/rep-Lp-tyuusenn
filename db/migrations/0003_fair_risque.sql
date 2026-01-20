ALTER TABLE "account_balances" ADD COLUMN "account_type" "account_type";--> statement-breakpoint
ALTER TABLE "account_balances" ADD COLUMN "display_order" integer DEFAULT 0;