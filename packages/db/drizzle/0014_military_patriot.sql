ALTER TABLE "gameRecord" DROP CONSTRAINT "gameRecord_userId_user_id_fk";
--> statement-breakpoint
ALTER TABLE "gameRecord" DROP COLUMN IF EXISTS "userId";