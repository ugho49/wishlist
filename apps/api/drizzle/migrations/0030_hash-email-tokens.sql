-- The tokens sent by email are now stored hashed (see hashToken): the links already sent keep working.
UPDATE "user_password_verification" SET "token" = encode(sha256(convert_to("token", 'UTF8')), 'hex');--> statement-breakpoint
UPDATE "user_email_change_verification" SET "token" = encode(sha256(convert_to("token", 'UTF8')), 'hex');
