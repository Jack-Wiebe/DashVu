import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { WidgetKind, WidgetSize } from "@dashvu/validators";
import type { LucideProps } from "lucide-react";
import { parseWidgetSize } from "@dashvu/core";

import { Icons } from "@/components/Icons";
import type { WidgetComponentProps, WidgetConfig } from "@/types/widget";

export type WidgetGroup = "media" | "productivity" | "play" | "feeds" | "data" | "art" | "tools";

export const WIDGET_GROUPS: readonly WidgetGroup[] = [
  "productivity",
  "play",
  "feeds",
  "data",
  "art",
  "tools",
  "media",
];

export const WIDGET_GROUP_LABELS: Record<WidgetGroup, string> = {
  productivity: "Productivity",
  play: "Play",
  feeds: "Feeds & reading",
  data: "Live data",
  art: "Art & visual",
  tools: "Tools",
  media: "Media",
};

export type WidgetComponent =
  ComponentType<WidgetComponentProps> | LazyExoticComponent<ComponentType<WidgetComponentProps>>;

interface RegistryEntry {
  kind: WidgetKind;
  Type: WidgetComponent;
  Icon?: ComponentType<LucideProps>;
  defaultTitle: string;
  defaultSize: WidgetSize;
  group: WidgetGroup;
}

/**
 * Widgets are code-split: each `Type` is a lazy chunk, so the first load only
 * pulls the widgets on the current dashboard (plus the shared page bundle).
 */
export const WIDGET_REGISTRY: Record<WidgetKind, RegistryEntry> = {
  spotify: {
    kind: "spotify",
    Type: lazy(() => import("@/components/widgets/SpotifyWidget")),
    Icon: Icons.spotify,
    defaultTitle: "Now Playing",
    defaultSize: "1w1h",
    group: "media",
  },
  gallery: {
    kind: "gallery",
    Type: lazy(() => import("@/components/widgets/GalleryWidget")),
    Icon: Icons.gallery,
    defaultTitle: "Gallery",
    defaultSize: "1w1h",
    group: "art",
  },
  calendar: {
    kind: "calendar",
    Type: lazy(() => import("@/components/widgets/CalendarWidget")),
    Icon: Icons.calendar,
    defaultTitle: "Calendar",
    defaultSize: "2w1h",
    group: "productivity",
  },
  weather: {
    kind: "weather",
    Type: lazy(() => import("@/components/widgets/WeatherWidget")),
    Icon: Icons.weather,
    defaultTitle: "Weather",
    defaultSize: "2w1h",
    group: "data",
  },
  funPack: {
    kind: "funPack",
    Type: lazy(() => import("@/components/widgets/FunPackWidget")),
    Icon: Icons.funPack,
    defaultTitle: "Daily Fun Pack",
    defaultSize: "2w1h",
    group: "play",
  },
  planner: {
    kind: "planner",
    Type: lazy(() => import("@/components/widgets/PlannerWidget")),
    Icon: Icons.planner,
    defaultTitle: "Planner",
    defaultSize: "2w1h",
    group: "productivity",
  },
  canvas: {
    kind: "canvas",
    Type: lazy(() => import("@/components/widgets/GenerativeArtWidget")),
    Icon: Icons.canvas,
    defaultTitle: "Generative Art",
    defaultSize: "2w1h",
    group: "art",
  },
  news: {
    kind: "news",
    Type: lazy(() => import("@/components/widgets/NewsWidget")),
    Icon: Icons.news,
    defaultTitle: "News Briefing",
    defaultSize: "2w1h",
    group: "feeds",
  },
  discover: {
    kind: "discover",
    Type: lazy(() => import("@/components/widgets/DiscoverWidget")),
    Icon: Icons.discover,
    defaultTitle: "Discover",
    defaultSize: "2w1h",
    group: "art",
  },
  dictionary: {
    kind: "dictionary",
    Type: lazy(() => import("@/components/widgets/DictionaryWidget")),
    Icon: Icons.dictionary,
    defaultTitle: "Dictionary",
    defaultSize: "2w1h",
    group: "feeds",
  },
  map: {
    kind: "map",
    Type: lazy(() => import("@/components/widgets/MapWidget")),
    Icon: Icons.map,
    defaultTitle: "Map",
    defaultSize: "2w1h",
    group: "tools",
  },
  calculator: {
    kind: "calculator",
    Type: lazy(() => import("@/components/widgets/CalculatorWidget")),
    Icon: Icons.calculator,
    defaultTitle: "Calculator",
    defaultSize: "1w1h",
    group: "tools",
  },
  wordGame: {
    kind: "wordGame",
    Type: lazy(() => import("@/components/widgets/WordGameWidget")),
    Icon: Icons.wordGame,
    defaultTitle: "Daily Word",
    defaultSize: "2w2h",
    group: "play",
  },
  trivia: {
    kind: "trivia",
    Type: lazy(() => import("@/components/widgets/TriviaWidget")),
    Icon: Icons.trivia,
    defaultTitle: "Trivia",
    defaultSize: "2w2h",
    group: "play",
  },
  typingTest: {
    kind: "typingTest",
    Type: lazy(() => import("@/components/widgets/TypingTestWidget")),
    Icon: Icons.typingTest,
    defaultTitle: "Typing Test",
    defaultSize: "2w2h",
    group: "play",
  },
  nonogram: {
    kind: "nonogram",
    Type: lazy(() => import("@/components/widgets/NonogramWidget")),
    Icon: Icons.nonogram,
    defaultTitle: "Mini Nonogram",
    defaultSize: "1w2h",
    group: "play",
  },
  decisionWheel: {
    kind: "decisionWheel",
    Type: lazy(() => import("@/components/widgets/DecisionWheelWidget")),
    Icon: Icons.decisionWheel,
    defaultTitle: "Decision Wheel",
    defaultSize: "1w2h",
    group: "play",
  },
  notes: {
    kind: "notes",
    Type: lazy(() => import("@/components/widgets/NotesWidget")),
    Icon: Icons.notes,
    defaultTitle: "Notes",
    defaultSize: "2w1h",
    group: "productivity",
  },
  habits: {
    kind: "habits",
    Type: lazy(() => import("@/components/widgets/HabitsWidget")),
    Icon: Icons.habits,
    defaultTitle: "Habits",
    defaultSize: "2w2h",
    group: "productivity",
  },
  focusTimer: {
    kind: "focusTimer",
    Type: lazy(() => import("@/components/widgets/FocusTimerWidget")),
    Icon: Icons.focusTimer,
    defaultTitle: "Focus Timer",
    defaultSize: "1w1h",
    group: "productivity",
  },
  countdown: {
    kind: "countdown",
    Type: lazy(() => import("@/components/widgets/CountdownWidget")),
    Icon: Icons.countdown,
    defaultTitle: "Countdown",
    defaultSize: "2w1h",
    group: "productivity",
  },
  worldClock: {
    kind: "worldClock",
    Type: lazy(() => import("@/components/widgets/WorldClockWidget")),
    Icon: Icons.worldClock,
    defaultTitle: "World Clock",
    defaultSize: "1w1h",
    group: "productivity",
  },
  bookmarks: {
    kind: "bookmarks",
    Type: lazy(() => import("@/components/widgets/BookmarksWidget")),
    Icon: Icons.bookmarks,
    defaultTitle: "Bookmarks",
    defaultSize: "2w1h",
    group: "productivity",
  },
};

export const WIDGET_KINDS = Object.keys(WIDGET_REGISTRY) as WidgetKind[];

const COLUMN_SPAN: Record<number, string> = {
  1: "",
  2: "md:col-span-2 lg:col-span-2",
  3: "md:col-span-2 lg:col-span-3",
};

const ROW_SPAN: Record<number, string> = {
  1: "",
  2: "row-span-2",
  3: "row-span-3",
  4: "row-span-4",
  5: "row-span-5",
  6: "row-span-6",
};

export function widgetSizeClasses(size: WidgetSize): string {
  const { width, height } = parseWidgetSize(size);
  return [COLUMN_SPAN[Math.min(width, 3)] ?? "", ROW_SPAN[Math.min(height, 6)] ?? ""]
    .filter(Boolean)
    .join(" ");
}

export function createWidget(kind: WidgetKind): WidgetConfig {
  const definition = WIDGET_REGISTRY[kind];

  return {
    id: crypto.randomUUID(),
    kind,
    title: definition.defaultTitle,
    size: definition.defaultSize,
    settings: null,
  };
}
