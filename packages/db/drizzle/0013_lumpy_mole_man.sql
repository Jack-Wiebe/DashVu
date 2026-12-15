DELETE FROM "gameRecord";--> statement-breakpoint
DROP INDEX IF EXISTS "gameRecord_user_game_key_idx";--> statement-breakpoint
ALTER TABLE "gameRecord" ADD COLUMN "groupId" text NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "gameRecord" ADD CONSTRAINT "gameRecord_groupId_widgetGroup_id_fk" FOREIGN KEY ("groupId") REFERENCES "public"."widgetGroup"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "gameRecord_group_game_key_idx" ON "gameRecord" USING btree ("groupId","game","key");