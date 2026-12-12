ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "club_names" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "move_in_date" text;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "move_out_date" text;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "lease_end_date" text;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "stay_months" double precision DEFAULT 6 NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "events_attended_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "weekly_suggestion_cap" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "suggestions_paused" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "weekly_notification_cap" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "notification_delivery" text DEFAULT 'batched_digest' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "quiet_hours_start" text DEFAULT '22:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "quiet_hours_end" text DEFAULT '09:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "suggestions_sent_this_week" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "notifications_sent_this_week" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sparks" ADD COLUMN IF NOT EXISTS "scope" text DEFAULT 'city' NOT NULL;--> statement-breakpoint
ALTER TABLE "sparks" ADD COLUMN IF NOT EXISTS "video_link" text;--> statement-breakpoint
ALTER TABLE "sparks" ADD COLUMN IF NOT EXISTS "partner_perk_id" text;--> statement-breakpoint
ALTER TABLE "sparks" ADD COLUMN IF NOT EXISTS "ai_why_matched" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "sparks" ADD COLUMN IF NOT EXISTS "estimated_cost" text DEFAULT 'Free' NOT NULL;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "availabilities" (
  "id" text PRIMARY KEY NOT NULL,
  "member_id" text NOT NULL REFERENCES "house_members"("id") ON DELETE cascade,
  "kind" text NOT NULL,
  "weekday_slot" text,
  "specific_date" text,
  "start_time" text,
  "end_time" text,
  "calendar_url" text,
  "label" text DEFAULT '' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "partners" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "category" text NOT NULL,
  "city" text DEFAULT 'Brussels' NOT NULL,
  "offer_headline" text NOT NULL,
  "description" text NOT NULL,
  "offer_terms" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "promo_code" text,
  "website_url" text DEFAULT '' NOT NULL,
  "is_featured_sponsor" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
