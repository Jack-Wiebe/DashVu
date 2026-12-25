CREATE TABLE IF NOT EXISTS "bookmark" (
	"id" text PRIMARY KEY NOT NULL,
	"groupId" text NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "habitCheckin" (
	"id" text PRIMARY KEY NOT NULL,
	"habitId" text NOT NULL,
	"date" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "habit" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"name" text NOT NULL,
	"cadence" text DEFAULT 'daily' NOT NULL,
	"targetPerWeek" integer,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "note" (
	"id" text PRIMARY KEY NOT NULL,
	"groupId" text NOT NULL,
	"text" text NOT NULL,
	"source" text,
	"url" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_groupId_widgetGroup_id_fk" FOREIGN KEY ("groupId") REFERENCES "public"."widgetGroup"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "habitCheckin" ADD CONSTRAINT "habitCheckin_habitId_habit_id_fk" FOREIGN KEY ("habitId") REFERENCES "public"."habit"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "habit" ADD CONSTRAINT "habit_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "note" ADD CONSTRAINT "note_groupId_widgetGroup_id_fk" FOREIGN KEY ("groupId") REFERENCES "public"."widgetGroup"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bookmark_groupId_idx" ON "bookmark" USING btree ("groupId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "habitCheckin_habit_date_idx" ON "habitCheckin" USING btree ("habitId","date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "habitCheckin_habitId_idx" ON "habitCheckin" USING btree ("habitId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "habit_userId_idx" ON "habit" USING btree ("userId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "note_groupId_idx" ON "note" USING btree ("groupId");