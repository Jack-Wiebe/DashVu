CREATE TABLE IF NOT EXISTS "notePage" (
	"id" text PRIMARY KEY NOT NULL,
	"groupId" text NOT NULL,
	"name" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"isInbox" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "note" DROP CONSTRAINT "note_groupId_widgetGroup_id_fk";
--> statement-breakpoint
DROP INDEX IF EXISTS "note_groupId_idx";--> statement-breakpoint
DELETE FROM "note";--> statement-breakpoint
ALTER TABLE "note" ADD COLUMN "pageId" text NOT NULL;--> statement-breakpoint
ALTER TABLE "note" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "note" ADD COLUMN "content" jsonb DEFAULT '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "notePage" ADD CONSTRAINT "notePage_groupId_widgetGroup_id_fk" FOREIGN KEY ("groupId") REFERENCES "public"."widgetGroup"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notePage_groupId_idx" ON "notePage" USING btree ("groupId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "notePage_inbox_idx" ON "notePage" USING btree ("groupId") WHERE "notePage"."isInbox";--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "note" ADD CONSTRAINT "note_pageId_notePage_id_fk" FOREIGN KEY ("pageId") REFERENCES "public"."notePage"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "note_pageId_idx" ON "note" USING btree ("pageId");--> statement-breakpoint
ALTER TABLE "note" DROP COLUMN IF EXISTS "groupId";