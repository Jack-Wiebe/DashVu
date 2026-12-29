import { bookmarksRouter } from "./routers/bookmarks";
import { calendarRouter } from "./routers/calendar";
import { dashboardRouter } from "./routers/dashboard";
import { dictionaryRouter } from "./routers/dictionary";
import { discoverRouter } from "./routers/discover";
import { funPackRouter } from "./routers/funPack";
import { gameRouter } from "./routers/game";
import { habitsRouter } from "./routers/habits";
import { mapsRouter } from "./routers/maps";
import { newsRouter } from "./routers/news";
import { notesRouter } from "./routers/notes";
import { plannerRouter } from "./routers/planner";
import { spotifyRouter } from "./routers/spotify";
import { triviaRouter } from "./routers/trivia";
import { userRouter } from "./routers/user";
import { weatherRouter } from "./routers/weather";
import { router, t } from "./trpc";

export const appRouter = router({
  spotify: spotifyRouter,
  calendar: calendarRouter,
  weather: weatherRouter,
  funPack: funPackRouter,
  planner: plannerRouter,
  news: newsRouter,
  discover: discoverRouter,
  dictionary: dictionaryRouter,
  map: mapsRouter,
  dashboard: dashboardRouter,
  user: userRouter,
  game: gameRouter,
  trivia: triviaRouter,
  notes: notesRouter,
  habits: habitsRouter,
  bookmarks: bookmarksRouter,
});

export const createCaller = t.createCallerFactory(appRouter);

export type AppRouter = typeof appRouter;

export { createContext } from "./context";
export type { Context, ContextInput, SessionUser } from "./context";

export { CONNECTORS, getConnector } from "./connectors/registry";

export { fetchCached, invalidateCached, clearCache } from "./cache";
export { getBookmarkIconForUser } from "./bookmark-icon";
export { fetchBookmarkIcon, fetchBookmarkMetadata, BookmarkFetchError } from "./bookmarks";
export { rateLimit, RateLimitError, resetRateLimits } from "./ratelimit";

export { createLogger } from "./logger";
export type { Logger, LogLevel } from "./logger";

export { resolveEntitlements, FREE_ENTITLEMENTS } from "./entitlements";
export type { Entitlements } from "./entitlements";
