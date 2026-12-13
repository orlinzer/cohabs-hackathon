CREATE TABLE "batch_items" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'running_low' NOT NULL,
	"split_mode" text DEFAULT 'all_home' NOT NULL,
	"opted_in_member_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"added_by_member_id" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "batch_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" text NOT NULL,
	"total_eur" numeric(10, 2) NOT NULL,
	"active_member_count" integer NOT NULL,
	"summary_text" text NOT NULL,
	"confirmed_by_member_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "house_members" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"room" text NOT NULL,
	"avatar_initials" text NOT NULL,
	"dietary" text DEFAULT 'none' NOT NULL,
	"is_away_this_week" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
