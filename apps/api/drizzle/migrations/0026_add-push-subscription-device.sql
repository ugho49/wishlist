ALTER TABLE "push_subscription" ADD COLUMN "user_agent" varchar(1000);--> statement-breakpoint
ALTER TABLE "push_subscription" ADD COLUMN "browser" varchar(100) DEFAULT 'Navigateur inconnu' NOT NULL;--> statement-breakpoint
ALTER TABLE "push_subscription" ADD COLUMN "browser_version" varchar(50);--> statement-breakpoint
ALTER TABLE "push_subscription" ADD COLUMN "os" varchar(100) DEFAULT 'Système inconnu' NOT NULL;--> statement-breakpoint
ALTER TABLE "push_subscription" ADD COLUMN "os_version" varchar(50);--> statement-breakpoint
ALTER TABLE "push_subscription" ADD COLUMN "device_type" "user_session_device_type" DEFAULT 'unknown' NOT NULL;--> statement-breakpoint
ALTER TABLE "push_subscription" ADD COLUMN "vendor" varchar(100);--> statement-breakpoint
ALTER TABLE "push_subscription" ADD COLUMN "model" varchar(100);--> statement-breakpoint
ALTER TABLE "push_subscription" ADD COLUMN "label" varchar(200) DEFAULT 'Appareil inconnu' NOT NULL;