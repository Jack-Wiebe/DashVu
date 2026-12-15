CREATE TABLE IF NOT EXISTS "gameRecord" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"game" text NOT NULL,
	"key" text NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "gameRecord" ADD CONSTRAINT "gameRecord_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "gameRecord_user_game_key_idx" ON "gameRecord" USING btree ("userId","game","key");