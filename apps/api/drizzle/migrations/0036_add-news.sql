ALTER TYPE "public"."notification_type" ADD VALUE 'news';--> statement-breakpoint
CREATE TABLE "news_receipt" (
	"user_id" uuid NOT NULL,
	"edition" varchar(50) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "news_receipt_user_id_edition_pk" PRIMARY KEY("user_id","edition")
);
--> statement-breakpoint
CREATE TABLE "news_sending" (
	"edition" varchar(50) PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "news_receipt" ADD CONSTRAINT "news_receipt_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;