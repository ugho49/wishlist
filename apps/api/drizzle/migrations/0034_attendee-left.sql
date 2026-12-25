ALTER TABLE "event_attendee" DROP CONSTRAINT "chk_user";--> statement-breakpoint
ALTER TABLE "event_attendee" ADD COLUMN "left_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "event_attendee" ADD CONSTRAINT "chk_user" CHECK (num_nonnulls(user_id, temp_user_email, left_at) = 1);