ALTER TABLE "event_attendee" DROP CONSTRAINT "event_attendee_event_id_user_id_temp_user_email_key";--> statement-breakpoint
-- The old constraint blocked nothing, so the same person may be there twice in an event. Keep one attendee per person,
-- the one with the most rights, then merge the participations in the Secret Santa of the event.
CREATE TEMPORARY TABLE "attendee_duplicate" AS
SELECT "id" AS "duplicate_id", "kept_id" FROM (
  SELECT "id", first_value("id") OVER (
    PARTITION BY "event_id", "user_id", "temp_user_email"
    ORDER BY CASE "role" WHEN 'creator' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, "id"
  ) AS "kept_id"
  FROM "event_attendee"
) AS "ranked"
WHERE "id" <> "kept_id";--> statement-breakpoint
CREATE TEMPORARY TABLE "participant_duplicate" AS
SELECT "id" AS "duplicate_id", "kept_id", "secret_santa_id" FROM (
  SELECT "participant"."id", "participant"."secret_santa_id", first_value("participant"."id") OVER (
    PARTITION BY "participant"."secret_santa_id", COALESCE("attendee"."kept_id", "participant"."attendee_id")
    ORDER BY "participant"."created_at", "participant"."id"
  ) AS "kept_id"
  FROM "secret_santa_user" AS "participant"
  LEFT JOIN "attendee_duplicate" AS "attendee" ON "attendee"."duplicate_id" = "participant"."attendee_id"
) AS "ranked"
WHERE "id" <> "kept_id";--> statement-breakpoint
-- Whoever drew a duplicate still gives to the same person
UPDATE "secret_santa_user" AS "participant" SET "draw_user_id" = "duplicate"."kept_id"
FROM "participant_duplicate" AS "duplicate"
WHERE "participant"."draw_user_id" = "duplicate"."duplicate_id";--> statement-breakpoint
-- Someone who had drawn their own duplicate gives to the person that the duplicate had drawn
UPDATE "secret_santa_user" AS "participant" SET "draw_user_id" = (
  SELECT "other"."draw_user_id"
  FROM "participant_duplicate" AS "duplicate"
  INNER JOIN "secret_santa_user" AS "other" ON "other"."id" = "duplicate"."duplicate_id"
  WHERE "duplicate"."kept_id" = "participant"."id" AND "other"."draw_user_id" <> "participant"."id"
  LIMIT 1
)
WHERE "participant"."draw_user_id" = "participant"."id";--> statement-breakpoint
UPDATE "secret_santa_user" AS "participant" SET "exclusions" = ARRAY(
  SELECT DISTINCT COALESCE("excluded_duplicate"."kept_id", "exclusion"."id")
  FROM "secret_santa_user" AS "source"
  CROSS JOIN LATERAL unnest("source"."exclusions") AS "exclusion"("id")
  LEFT JOIN "participant_duplicate" AS "excluded_duplicate" ON "excluded_duplicate"."duplicate_id" = "exclusion"."id"
  WHERE (
    "source"."id" = "participant"."id"
    OR "source"."id" IN (SELECT "duplicate_id" FROM "participant_duplicate" WHERE "kept_id" = "participant"."id")
  )
  AND COALESCE("excluded_duplicate"."kept_id", "exclusion"."id") <> "participant"."id"
)
WHERE "participant"."secret_santa_id" IN (SELECT "secret_santa_id" FROM "participant_duplicate");--> statement-breakpoint
DELETE FROM "secret_santa_user" WHERE "id" IN (SELECT "duplicate_id" FROM "participant_duplicate");--> statement-breakpoint
UPDATE "secret_santa_user" AS "participant" SET "attendee_id" = "duplicate"."kept_id"
FROM "attendee_duplicate" AS "duplicate"
WHERE "participant"."attendee_id" = "duplicate"."duplicate_id";--> statement-breakpoint
DELETE FROM "event_attendee" WHERE "id" IN (SELECT "duplicate_id" FROM "attendee_duplicate");--> statement-breakpoint
DROP TABLE "participant_duplicate";--> statement-breakpoint
DROP TABLE "attendee_duplicate";--> statement-breakpoint
ALTER TABLE "user_session" ADD COLUMN "token_family_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "event_attendee" ADD CONSTRAINT "event_attendee_event_id_user_id_key" UNIQUE("event_id","user_id");--> statement-breakpoint
ALTER TABLE "event_attendee" ADD CONSTRAINT "event_attendee_event_id_temp_user_email_key" UNIQUE("event_id","temp_user_email");--> statement-breakpoint
ALTER TABLE "user_session" ADD CONSTRAINT "user_session_token_family_hash_key" UNIQUE("token_family_hash");