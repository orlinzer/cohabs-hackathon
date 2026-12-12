ALTER TABLE "houses" ADD COLUMN IF NOT EXISTS "city" text DEFAULT 'Brussels' NOT NULL;--> statement-breakpoint
ALTER TABLE "houses" ADD COLUMN IF NOT EXISTS "atmosphere" text DEFAULT 'Lively' NOT NULL;--> statement-breakpoint
ALTER TABLE "houses" ADD COLUMN IF NOT EXISTS "energy_class" text DEFAULT 'B' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "interests" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "want_to_try" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "availability" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "group_size_pref" text DEFAULT 'small' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "job" text DEFAULT 'Resident' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "nationality" text DEFAULT 'BE' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "bio" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "is_house_ambassador" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "open_to_cross_house" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN IF NOT EXISTS "hero_points" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sparks" (
	"id" text PRIMARY KEY NOT NULL,
	"city" text DEFAULT 'Brussels' NOT NULL,
	"house_id" text DEFAULT 'flagey-10' NOT NULL,
	"title" text NOT NULL,
	"activity_tag" text NOT NULL,
	"cohabs_category" text NOT NULL,
	"description" text NOT NULL,
	"time_slot" text NOT NULL,
	"scheduled_label" text NOT NULL,
	"location" text NOT NULL,
	"min_participants" integer DEFAULT 2 NOT NULL,
	"max_participants" integer DEFAULT 5 NOT NULL,
	"status" text DEFAULT 'suggested' NOT NULL,
	"origin" text DEFAULT 'auto_match' NOT NULL,
	"created_by_member_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "spark_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"spark_id" text NOT NULL,
	"member_id" text NOT NULL,
	"status" text DEFAULT 'invited' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "spark_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"spark_id" text NOT NULL,
	"member_id" text NOT NULL,
	"member_name" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "spark_participants" ADD CONSTRAINT "spark_participants_spark_id_sparks_id_fk" FOREIGN KEY ("spark_id") REFERENCES "public"."sparks"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "spark_participants" ADD CONSTRAINT "spark_participants_member_id_house_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."house_members"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "spark_messages" ADD CONSTRAINT "spark_messages_spark_id_sparks_id_fk" FOREIGN KEY ("spark_id") REFERENCES "public"."sparks"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "spark_participants_spark_member_idx" ON "spark_participants" USING btree ("spark_id","member_id");
