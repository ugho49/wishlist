CREATE INDEX "event_attendee_user_id_idx" ON "event_attendee" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "event_wishlist_wishlist_id_idx" ON "event_wishlist" USING btree ("wishlist_id");--> statement-breakpoint
CREATE INDEX "item_wishlist_id_idx" ON "item" USING btree ("wishlist_id");--> statement-breakpoint
CREATE INDEX "item_import_source_id_idx" ON "item" USING btree ("import_source_id");--> statement-breakpoint
CREATE INDEX "item_taker_user_id_idx" ON "item_taker" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "secret_santa_user_attendee_id_idx" ON "secret_santa_user" USING btree ("attendee_id");--> statement-breakpoint
CREATE INDEX "user_email_change_verification_user_id_idx" ON "user_email_change_verification" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_email_change_verification_session_id_idx" ON "user_email_change_verification" USING btree ("requested_by_session_id");--> statement-breakpoint
CREATE INDEX "user_password_verification_user_id_idx" ON "user_password_verification" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "wishlist_owner_id_idx" ON "wishlist" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "wishlist_co_owner_id_idx" ON "wishlist" USING btree ("co_owner_id");