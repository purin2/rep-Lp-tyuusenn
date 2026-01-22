CREATE TYPE "public"."email_status" AS ENUM('not_sent', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('male', 'female', 'other', 'prefer_not_to_say');--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "age" integer;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "gender" "gender";--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "phone" varchar(20);--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "basic_info_submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "career" text;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "source_url" varchar(500);--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "email_status" "email_status" DEFAULT 'not_sent' NOT NULL;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "email_sent_at" timestamp with time zone;