/**
 * Framework-agnostic business logic (pure functions only).
 *
 * Pure helpers such as `apps/web/src/lib/filters.ts` will move here so they can
 * be unit tested without React/Next dependencies.
 */
export const CORE_PACKAGE = "@dashvu/core";

export type { AuthKind, RatePolicy, ConnectorDefinition, Connector } from "./connector";

export { describeWeatherCode } from "./weather";
export { formatRelativeTime } from "./news";
export type { NewsItem } from "./news";
export { dailyIndex, utcDayNumber, utcDateKey } from "./discover";
export type { Artwork, SpaceImage } from "./discover";
export { WORD_OF_THE_DAY, stripHtml } from "./dictionary";
export type {
  DictionaryEntry,
  DictionaryMeaning,
  DictionaryDefinition,
  RelatedWord,
  RelatedRelation,
} from "./dictionary";
export {
  haversineMeters,
  decodePolyline,
  formatDuration,
  formatDistance,
  nearestNeighborOrder,
} from "./maps";
export type {
  TravelMode,
  GeoPoint,
  GeoPlace,
  RouteLeg,
  RouteResult,
  TransitLeg,
  TransitItinerary,
  RoutingRequest,
} from "./maps";
export { parseWidgetSize, widgetSize, isWidgetSize, normalizeWidgetSize } from "./widget-size";
export type { WidgetSpan } from "./widget-size";
export {
  resizeFromPointer,
  resizeFromKey,
  resizePreviewSize,
  resizeOutlineFromPointer,
  maxResizeWidth,
  resizeStartColumn,
} from "./widget-resize";
export type { WidgetResizeMetrics, WidgetResizeDelta, WidgetResizeOutline } from "./widget-resize";

export {
  dailyIndexFromKey,
  dayNumber,
  localDateKey,
  seededRandom,
  seededShuffle,
} from "./daily-seed";
export {
  WORD_ANSWERS,
  WORD_VALID,
  evaluateGuess,
  hardModeViolation,
  shareGrid,
  dailyWord,
  isWordLengthValid,
  isKnownWord,
  computeStreak,
} from "./word-game";
export type { LetterState, GuessRow } from "./word-game";
export { TYPING_DURATIONS, computeTypingResult, isPersonalBest, typingText } from "./typing-test";
export type { TypingDuration, TypingResult } from "./typing-test";
export {
  NONOGRAM_SIZES,
  NONOGRAM_DAILY_BANK,
  NONOGRAM_PRACTICE_BANK,
  parsePattern,
  cluesForLine,
  nonogramClues,
  emptyGrid,
  isNonogramSolved,
  countSolutions,
  dailyNonogram,
  practiceNonogram,
  nonogramDailyStats,
} from "./nonogram";
export type {
  NonogramGrid,
  NonogramClues,
  NonogramPuzzle,
  NonogramSize,
  NonogramSizeStats,
} from "./nonogram";
export { TRIVIA_CATEGORIES, scoreTrivia, decodeTriviaText } from "./trivia";
export type { TriviaCategory } from "./trivia";
export {
  wordWinTier,
  triviaWinTier,
  nonogramWinTier,
  typingBestBanner,
  confettiParticles,
  CONFETTI_COLORS,
} from "./celebration";
export type { WinBanner, ConfettiSpec } from "./celebration";
export {
  EMPTY_NOTE_DOC,
  textToDoc,
  docToText,
  extractListItems,
  combineNoteDocs,
  byteLengthOf,
  slashQueryFromBlockText,
  filterSlashCommands,
} from "./notes";
export type { NoteDoc, NoteDocNode, SlashCommandLike } from "./notes";
export {
  HABIT_HEATMAP_MIN_WEEKS,
  HABIT_HEATMAP_MAX_WEEKS,
  addDaysToKey,
  weekdayIndex,
  weekStartKey,
  startOfCurrentWeek,
  heatmapWeeksForWidth,
  buildHabitHeatmap,
  dailyHabitStreak,
  weeklyHabitStreak,
  currentWeekCount,
  selectVisibleHabitIds,
  HABIT_COLOR_PALETTE,
  resolveHabitColor,
  dailyBestStreak,
  weeklyBestStreak,
  habitBestStreak,
  habitCompletionRate,
  heatmapMonthLabels,
} from "./habits";
export type { HabitCadence, HeatmapDay, HeatmapWeek, HeatmapMonthLabel } from "./habits";
export {
  DEFAULT_WORK_MIN,
  DEFAULT_BREAK_MIN,
  focusModeDurationMs,
  parseFocusTimerSettings,
  formatFocusMs,
  startFocusTimer,
  pauseFocusTimer,
  resetFocusTimer,
  completeFocusSegment,
  tickFocusTimer,
} from "./focus-timer";
export type { FocusTimerStatus, FocusTimerMode, FocusTimerState } from "./focus-timer";
export {
  daysUntilDateKey,
  formatCountdown,
  formatCountdownDate,
  validCountdownDateKey,
} from "./countdown";
export type { CountdownItem } from "./countdown";
export {
  WORLD_CITIES,
  cityLabel,
  worldCityById,
  filterWorldCities,
  hoursInTimeZone,
  clockBandForHour,
  worldClockBand,
  formatWorldClockTime,
  formatWorldClockDay,
  localTimeZone,
} from "./world-clock";
export type { WorldCity, WorldClockBand } from "./world-clock";
export {
  normalizeBookmarkUrl,
  bookmarkTitleFromUrl,
  faviconUrlFor,
  isPrivateIp,
  isBlockedBookmarkHostname,
  decodeHtmlEntities,
  extractBookmarkTitle,
  extractFaviconUrl,
  parseBookmarksHtml,
} from "./bookmarks";
export type { ImportedBookmark } from "./bookmarks";
export {
  TRANSFER_LIMITS,
  TRANSFER_RECEIVER_CAPABILITIES,
  TRANSFER_KIND_LABELS,
  truncateText,
  resolveTransferTargets,
  buildPlannerTodoTexts,
  buildDictionaryNotePayload,
  buildFunPackNotePayload,
  buildNoteSectionPayload,
  buildNoteTabPayload,
} from "./transfer";
export type {
  TransferPayloadKind,
  TransferPayload,
  TransferWidgetRef,
  TransferTarget,
  ResolveTransferTargetsOptions,
} from "./transfer";
