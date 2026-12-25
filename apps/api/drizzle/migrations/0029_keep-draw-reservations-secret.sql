ALTER TABLE "item_taker" ADD COLUMN "made_during_draw" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- What is reserved right now on the lists of a running draw keeps its secret too, whatever happens to the draw.
-- Same scope as RunningDrawParticipants: a list in surprise mode, linked to the event of a started Secret Santa in
-- which both its owner and the reserver take part.
UPDATE "item_taker" AS "taker"
SET "made_during_draw" = true
FROM "item"
INNER JOIN "wishlist" ON "wishlist"."id" = "item"."wishlist_id" AND "wishlist"."mode" = 'surprise'
WHERE "item"."id" = "taker"."item_id"
  AND "taker"."user_id" <> "wishlist"."owner_id"
  AND EXISTS (
    SELECT 1
    FROM "event_wishlist"
    INNER JOIN "secret_santa" ON "secret_santa"."event_id" = "event_wishlist"."event_id" AND "secret_santa"."status" = 'started'
    INNER JOIN "secret_santa_user" AS "owner_santa" ON "owner_santa"."secret_santa_id" = "secret_santa"."id"
    INNER JOIN "event_attendee" AS "owner_attendee" ON "owner_attendee"."id" = "owner_santa"."attendee_id"
    INNER JOIN "secret_santa_user" AS "taker_santa" ON "taker_santa"."secret_santa_id" = "secret_santa"."id"
    INNER JOIN "event_attendee" AS "taker_attendee" ON "taker_attendee"."id" = "taker_santa"."attendee_id"
    WHERE "event_wishlist"."wishlist_id" = "wishlist"."id"
      AND "owner_attendee"."user_id" = "wishlist"."owner_id"
      AND "taker_attendee"."user_id" = "taker"."user_id"
  );
