CREATE TABLE "user_email_verification" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"code_hash" varchar(200) NOT NULL,
	"expired_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "email_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_email_verification" ADD CONSTRAINT "user_email_verification_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- The accounts made before this check are trusted: they keep their invitations, and nobody is asked for a code
UPDATE "user" SET "email_verified_at" = "created_at";
