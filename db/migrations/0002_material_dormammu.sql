CREATE TYPE "public"."processing_status" AS ENUM('pending', 'processing', 'completed', 'error');--> statement-breakpoint
CREATE TABLE "audit_materiality" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"fiscal_year_id" uuid NOT NULL,
	"materiality_base" numeric(18, 2),
	"performance_materiality" numeric(18, 2),
	"trivial_threshold" numeric(18, 2),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_materiality" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "document_uploads" ADD COLUMN "storage_path" text NOT NULL;--> statement-breakpoint
ALTER TABLE "document_uploads" ADD COLUMN "processing_status" "processing_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "document_uploads" ADD COLUMN "error_message" text;--> statement-breakpoint
ALTER TABLE "document_uploads" ADD COLUMN "processed_at" timestamp;--> statement-breakpoint
ALTER TABLE "audit_materiality" ADD CONSTRAINT "audit_materiality_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_materiality" ADD CONSTRAINT "audit_materiality_fiscal_year_id_fiscal_years_id_fk" FOREIGN KEY ("fiscal_year_id") REFERENCES "public"."fiscal_years"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "audit_materiality_select_policy" ON "audit_materiality" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "audit_materiality_insert_policy" ON "audit_materiality" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "audit_materiality_update_policy" ON "audit_materiality" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "audit_materiality_delete_policy" ON "audit_materiality" AS PERMISSIVE FOR DELETE TO "authenticated" USING (true);