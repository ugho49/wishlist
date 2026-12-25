CREATE TYPE "public"."wishlist_occasion" AS ENUM('wedding', 'birth', 'birthday', 'housewarming', 'other');--> statement-breakpoint
ALTER TABLE "wishlist" ADD COLUMN "is_public" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "wishlist" ADD COLUMN "public_token" varchar(40);--> statement-breakpoint
ALTER TABLE "wishlist" ADD COLUMN "occasion" "wishlist_occasion";--> statement-breakpoint
ALTER TABLE "wishlist" ADD COLUMN "occasion_date" date;--> statement-breakpoint
ALTER TABLE "wishlist" ADD CONSTRAINT "wishlist_public_token_key" UNIQUE("public_token");--> statement-breakpoint
ALTER TABLE "wishlist" ADD CONSTRAINT "chk_public_token" CHECK (NOT is_public OR public_token IS NOT NULL);