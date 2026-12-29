import type { AdapterAccountType } from "@auth/core/adapters";
import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * Auth.js core tables. Column names match what `@auth/drizzle-adapter`
 * expects so the tables can be passed to `DrizzleAdapter` directly.
 */

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").notNull(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [primaryKey({ columns: [account.provider, account.providerAccountId] })]
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })]
);

/**
 * Application tables for user configuration.
 */

export const dashboards = pgTable("dashboard", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull().default("My Dashboard"),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

/**
 * A per-user, per-kind widget instance. It owns the widget's display name, its
 * settings, and its content. Widgets that point at the same group share all of
 * that across dashboards; the default group makes every widget of a kind shared
 * until it is pointed at another instance.
 */
export const widgetGroups = pgTable(
  "widgetGroup",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    isDefault: boolean("isDefault").notNull().default(false),
    settings: jsonb("settings").$type<Record<string, unknown>>(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (group) => [
    uniqueIndex("widgetGroup_default_idx")
      .on(group.userId, group.kind)
      .where(sql`${group.isDefault}`),
    index("widgetGroup_userId_idx").on(group.userId),
  ]
);

/**
 * A widget placement: an instance (`groupId`) shown on a dashboard. Layout
 * (`position`, `size`) lives here because the same instance can be placed
 * differently on each dashboard; everything else lives on the instance.
 */
export const widgets = pgTable("widget", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  dashboardId: text("dashboardId")
    .notNull()
    .references(() => dashboards.id, { onDelete: "cascade" }),
  groupId: text("groupId")
    .notNull()
    .references(() => widgetGroups.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  position: integer("position").notNull().default(0),
  size: text("size").notNull().default("1w1h"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
});

export const userPreferences = pgTable("userPreferences", {
  userId: text("userId")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme").notNull().default("dark"),
  settings: jsonb("settings").$type<Record<string, unknown>>(),
  lastActiveDeviceId: text("lastActiveDeviceId"),
  activeDashboardId: text("activeDashboardId").references(() => dashboards.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

/**
 * Generic per-group content items (e.g. the planner widget's notes, todos, and
 * countdowns). `mode` separates the item lists within a single widget group.
 */
export const widgetItems = pgTable(
  "widgetItem",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    groupId: text("groupId")
      .notNull()
      .references(() => widgetGroups.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    position: integer("position").notNull().default(0),
    text: text("text").notNull(),
    checked: boolean("checked").notNull().default(false),
    date: timestamp("date", { mode: "date" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (item) => [index("widgetItem_groupId_mode_idx").on(item.groupId, item.mode)]
);

/** Reusable places saved by a user, shared across all of their map instances. */
export const savedLocations = pgTable(
  "savedLocation",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    lat: doublePrecision("lat").notNull(),
    lon: doublePrecision("lon").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (location) => [index("savedLocation_userId_idx").on(location.userId)]
);

/**
 * Per-instance game progress and history. `key` is the game's natural
 * identifier (a `YYYY-MM-DD` day for daily games, a duration for typing
 * records), so the unique index makes result writes idempotent. Records
 * belong to the widget instance (`groupId`), like other widget content.
 */
export const gameRecords = pgTable(
  "gameRecord",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    groupId: text("groupId")
      .notNull()
      .references(() => widgetGroups.id, { onDelete: "cascade" }),
    game: text("game").notNull(),
    key: text("key").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (record) => [
    uniqueIndex("gameRecord_group_game_key_idx").on(record.groupId, record.game, record.key),
  ]
);

/** Tabs (pages) in a Notes instance; the pinned Inbox is flagged `isInbox`. */
export const notePages = pgTable(
  "notePage",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    groupId: text("groupId")
      .notNull()
      .references(() => widgetGroups.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull().default(0),
    isInbox: boolean("isInbox").notNull().default(false),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (page) => [
    index("notePage_groupId_idx").on(page.groupId),
    uniqueIndex("notePage_inbox_idx")
      .on(page.groupId)
      .where(sql`${page.isInbox}`),
  ]
);

/** Rich-text sections stacked inside a Notes page. */
export const notes = pgTable(
  "note",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    pageId: text("pageId")
      .notNull()
      .references(() => notePages.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    content: jsonb("content")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({ type: "doc", content: [{ type: "paragraph" }] }),
    text: text("text").notNull(),
    source: text("source"),
    url: text("url"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (note) => [index("note_pageId_idx").on(note.pageId)]
);

/** Per-user habit definitions; each widget instance shows a subset via settings. */
export const habits = pgTable(
  "habit",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    cadence: text("cadence").notNull().default("daily"),
    targetPerWeek: integer("targetPerWeek"),
    color: text("color"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (habit) => [index("habit_userId_idx").on(habit.userId)]
);

/** One check-in per habit per local calendar day (`YYYY-MM-DD`). */
export const habitCheckins = pgTable(
  "habitCheckin",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    habitId: text("habitId")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (checkin) => [
    uniqueIndex("habitCheckin_habit_date_idx").on(checkin.habitId, checkin.date),
    index("habitCheckin_habitId_idx").on(checkin.habitId),
  ]
);

/** Bookmark shelf entries per widget instance. */
export const bookmarks = pgTable(
  "bookmark",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    groupId: text("groupId")
      .notNull()
      .references(() => widgetGroups.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    url: text("url").notNull(),
    faviconUrl: text("faviconUrl"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (bookmark) => [index("bookmark_groupId_idx").on(bookmark.groupId)]
);
