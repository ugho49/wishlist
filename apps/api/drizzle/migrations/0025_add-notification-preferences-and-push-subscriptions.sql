CREATE TYPE "public"."notification_channel" AS ENUM('email', 'email_and_push', 'push', 'none');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('new_items', 'added_to_event', 'wishlist_reminder', 'added_as_co_owner', 'secret_santa', 'birthday_reminder');--> statement-breakpoint
CREATE TABLE "push_subscription" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" varchar(200) NOT NULL,
	"auth" varchar(200) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "push_subscription_endpoint_key" UNIQUE("endpoint")
);
--> statement-breakpoint
CREATE TABLE "user_notification_preference" (
	"user_id" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"channel" "notification_channel" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_notification_preference_user_id_type_pk" PRIMARY KEY("user_id","type")
);
--> statement-breakpoint
-- Keep the emails the users had turned off: those notifications stay off.
INSERT INTO "user_notification_preference" ("user_id", "type", "channel", "created_at", "updated_at")
SELECT "user_id", 'new_items', 'none', "created_at", "updated_at" FROM "user_email_setting" WHERE "daily_new_item_notification" = false;--> statement-breakpoint
INSERT INTO "user_notification_preference" ("user_id", "type", "channel", "created_at", "updated_at")
SELECT "user_id", 'birthday_reminder', 'none', "created_at", "updated_at" FROM "user_email_setting" WHERE "birthday_reminder" = false;--> statement-breakpoint
DROP TABLE "user_email_setting" CASCADE;--> statement-breakpoint
ALTER TABLE "push_subscription" ADD CONSTRAINT "push_subscription_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_notification_preference" ADD CONSTRAINT "user_notification_preference_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "push_subscription_user_id_idx" ON "push_subscription" USING btree ("user_id");