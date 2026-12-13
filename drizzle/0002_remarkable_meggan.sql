CREATE TABLE "houses" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"neighborhood" text NOT NULL,
	"next_batch_cutoff" text DEFAULT 'Sunday 18:00' NOT NULL,
	"delivery_fee_eur" numeric(10, 2) DEFAULT '5.95' NOT NULL,
	"invite_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "houses_invite_code_unique" UNIQUE("invite_code")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"brand" text NOT NULL,
	"store" text NOT NULL,
	"category" text NOT NULL,
	"unit" text NOT NULL,
	"price_eur" numeric(10, 2) NOT NULL,
	"image_url" text,
	"dietary_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_staple" boolean DEFAULT false NOT NULL,
	"source" text DEFAULT 'seed' NOT NULL,
	"external_code" text,
	"last_scraped_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_external_code_unique" UNIQUE("external_code")
);
--> statement-breakpoint
CREATE TABLE "scrape_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store" text NOT NULL,
	"source" text NOT NULL,
	"status" text NOT NULL,
	"items_fetched" integer DEFAULT 0 NOT NULL,
	"items_upserted" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "batch_items" ADD COLUMN "house_id" text DEFAULT 'maison-louise' NOT NULL;--> statement-breakpoint
ALTER TABLE "batch_items" ADD COLUMN "is_recurring" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "batch_orders" ADD COLUMN "house_id" text DEFAULT 'maison-louise' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN "house_id" text DEFAULT 'maison-louise' NOT NULL;--> statement-breakpoint
ALTER TABLE "house_members" ADD COLUMN "user_id" uuid;--> statement-breakpoint
ALTER TABLE "house_members" ADD CONSTRAINT "house_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;