ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "opted_in_this_weekend" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "weekend_note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "social_scope" text DEFAULT 'city' NOT NULL;--> statement-breakpoint
ALTER TABLE "sparks" ADD COLUMN IF NOT EXISTS "finalized_plan" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "sparks" ADD COLUMN IF NOT EXISTS "dinner_kit" jsonb DEFAULT NULL;--> statement-breakpoint
ALTER TABLE "spark_participants" ADD COLUMN IF NOT EXISTS "commitment_status" text DEFAULT 'tentative' NOT NULL;
