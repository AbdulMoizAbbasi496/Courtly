CREATE INDEX "booking_slots_slot_id_idx" ON "booking_slots" USING btree ("slot_id");--> statement-breakpoint
CREATE INDEX "bookings_created_at_idx" ON "bookings" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "courts_published_sport_location_idx" ON "courts" USING btree ("sport_id","location_id") WHERE "courts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "courts_published_location_idx" ON "courts" USING btree ("location_id") WHERE "courts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "courts_published_price_idx" ON "courts" USING btree ("base_price_paisa","id") WHERE "courts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "courts_published_created_idx" ON "courts" USING btree ("created_at" DESC NULLS LAST,"id") WHERE "courts"."status" = 'published';