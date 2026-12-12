ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "social_scopes" jsonb DEFAULT '["city"]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "preferred_time_window" text DEFAULT '18:00-22:00' NOT NULL;--> statement-breakpoint
UPDATE "house_members" SET "availability" = '["fri_eve","sat_morn","sun_aft"]'::jsonb WHERE "availability" IS NULL OR jsonb_array_length("availability") = 0;
