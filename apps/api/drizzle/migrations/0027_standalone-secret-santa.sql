CREATE TYPE "public"."event_kind" AS ENUM('event', 'secret_santa');--> statement-breakpoint
ALTER TABLE "event" ADD COLUMN "kind" "event_kind" DEFAULT 'event' NOT NULL;--> statement-breakpoint
ALTER TABLE "secret_santa" ADD COLUMN "share_token" varchar(40);--> statement-breakpoint
ALTER TABLE "event_attendee" ADD COLUMN "temp_user_name" varchar(100);--> statement-breakpoint
ALTER TABLE "secret_santa_user" ADD COLUMN "reveal_token" varchar(40);--> statement-breakpoint
CREATE UNIQUE INDEX "secret_santa_user_reveal_token_key" ON "secret_santa_user" USING btree ("reveal_token");--> statement-breakpoint
ALTER TABLE "secret_santa" ADD CONSTRAINT "secret_santa_share_token_key" UNIQUE("share_token");