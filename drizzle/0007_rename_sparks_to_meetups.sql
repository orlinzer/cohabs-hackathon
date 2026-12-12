DO $$
BEGIN
  IF to_regclass('public.sparks') IS NOT NULL AND to_regclass('public.meetups') IS NULL THEN
    ALTER TABLE "sparks" RENAME TO "meetups";
  END IF;

  IF to_regclass('public.spark_participants') IS NOT NULL AND to_regclass('public.meetup_participants') IS NULL THEN
    ALTER TABLE "spark_participants" RENAME TO "meetup_participants";
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'meetup_participants' AND column_name = 'spark_id'
  ) THEN
    ALTER TABLE "meetup_participants" RENAME COLUMN "spark_id" TO "meetup_id";
  END IF;

  IF to_regclass('public.spark_messages') IS NOT NULL AND to_regclass('public.meetup_messages') IS NULL THEN
    ALTER TABLE "spark_messages" RENAME TO "meetup_messages";
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'meetup_messages' AND column_name = 'spark_id'
  ) THEN
    ALTER TABLE "meetup_messages" RENAME COLUMN "spark_id" TO "meetup_id";
  END IF;
END $$;
--> statement-breakpoint
UPDATE "meetups" SET "origin" = 'member_meetup' WHERE "origin" = 'member_spark';
--> statement-breakpoint
ALTER TABLE "house_members" DROP COLUMN IF EXISTS "hero_points";
--> statement-breakpoint
DROP TABLE IF EXISTS "availabilities";
