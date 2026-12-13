-- v0.23.0: Resident budget filter, multi-select group size preferences, and meetup estimated cost
ALTER TABLE house_members ADD COLUMN IF NOT EXISTS budget_pref TEXT NOT NULL DEFAULT 'any';
--> statement-breakpoint
ALTER TABLE house_members ADD COLUMN IF NOT EXISTS group_size_prefs JSONB NOT NULL DEFAULT '["small"]'::jsonb;
--> statement-breakpoint
ALTER TABLE meetups ADD COLUMN IF NOT EXISTS estimated_cost_eur INTEGER NOT NULL DEFAULT -1;
