export interface WorldCity {
  id: string;
  city: string;
  country: string;
  timeZone: string;
}

export const WORLD_CITIES: readonly WorldCity[] = [
  { id: "honolulu", city: "Honolulu", country: "USA", timeZone: "Pacific/Honolulu" },
  { id: "anchorage", city: "Anchorage", country: "USA", timeZone: "America/Anchorage" },
  { id: "los-angeles", city: "Los Angeles", country: "USA", timeZone: "America/Los_Angeles" },
  { id: "vancouver", city: "Vancouver", country: "Canada", timeZone: "America/Vancouver" },
  { id: "denver", city: "Denver", country: "USA", timeZone: "America/Denver" },
  { id: "chicago", city: "Chicago", country: "USA", timeZone: "America/Chicago" },
  { id: "mexico-city", city: "Mexico City", country: "Mexico", timeZone: "America/Mexico_City" },
  { id: "new-york", city: "New York", country: "USA", timeZone: "America/New_York" },
  { id: "toronto", city: "Toronto", country: "Canada", timeZone: "America/Toronto" },
  { id: "bogota", city: "Bogotá", country: "Colombia", timeZone: "America/Bogota" },
  { id: "lima", city: "Lima", country: "Peru", timeZone: "America/Lima" },
  { id: "sao-paulo", city: "São Paulo", country: "Brazil", timeZone: "America/Sao_Paulo" },
  {
    id: "buenos-aires",
    city: "Buenos Aires",
    country: "Argentina",
    timeZone: "America/Argentina/Buenos_Aires",
  },
  { id: "reykjavik", city: "Reykjavík", country: "Iceland", timeZone: "Atlantic/Reykjavik" },
  { id: "lisbon", city: "Lisbon", country: "Portugal", timeZone: "Europe/Lisbon" },
  { id: "london", city: "London", country: "UK", timeZone: "Europe/London" },
  { id: "dublin", city: "Dublin", country: "Ireland", timeZone: "Europe/Dublin" },
  { id: "madrid", city: "Madrid", country: "Spain", timeZone: "Europe/Madrid" },
  { id: "paris", city: "Paris", country: "France", timeZone: "Europe/Paris" },
  { id: "brussels", city: "Brussels", country: "Belgium", timeZone: "Europe/Brussels" },
  { id: "amsterdam", city: "Amsterdam", country: "Netherlands", timeZone: "Europe/Amsterdam" },
  { id: "berlin", city: "Berlin", country: "Germany", timeZone: "Europe/Berlin" },
  { id: "zurich", city: "Zurich", country: "Switzerland", timeZone: "Europe/Zurich" },
  { id: "rome", city: "Rome", country: "Italy", timeZone: "Europe/Rome" },
  { id: "vienna", city: "Vienna", country: "Austria", timeZone: "Europe/Vienna" },
  { id: "prague", city: "Prague", country: "Czechia", timeZone: "Europe/Prague" },
  { id: "warsaw", city: "Warsaw", country: "Poland", timeZone: "Europe/Warsaw" },
  { id: "stockholm", city: "Stockholm", country: "Sweden", timeZone: "Europe/Stockholm" },
  { id: "oslo", city: "Oslo", country: "Norway", timeZone: "Europe/Oslo" },
  { id: "copenhagen", city: "Copenhagen", country: "Denmark", timeZone: "Europe/Copenhagen" },
  { id: "helsinki", city: "Helsinki", country: "Finland", timeZone: "Europe/Helsinki" },
  { id: "athens", city: "Athens", country: "Greece", timeZone: "Europe/Athens" },
  { id: "istanbul", city: "Istanbul", country: "Türkiye", timeZone: "Europe/Istanbul" },
  { id: "moscow", city: "Moscow", country: "Russia", timeZone: "Europe/Moscow" },
  { id: "cairo", city: "Cairo", country: "Egypt", timeZone: "Africa/Cairo" },
  { id: "lagos", city: "Lagos", country: "Nigeria", timeZone: "Africa/Lagos" },
  { id: "nairobi", city: "Nairobi", country: "Kenya", timeZone: "Africa/Nairobi" },
  {
    id: "johannesburg",
    city: "Johannesburg",
    country: "South Africa",
    timeZone: "Africa/Johannesburg",
  },
  { id: "tel-aviv", city: "Tel Aviv", country: "Israel", timeZone: "Asia/Jerusalem" },
  { id: "dubai", city: "Dubai", country: "UAE", timeZone: "Asia/Dubai" },
  { id: "karachi", city: "Karachi", country: "Pakistan", timeZone: "Asia/Karachi" },
  { id: "mumbai", city: "Mumbai", country: "India", timeZone: "Asia/Kolkata" },
  { id: "delhi", city: "Delhi", country: "India", timeZone: "Asia/Kolkata" },
  { id: "bangkok", city: "Bangkok", country: "Thailand", timeZone: "Asia/Bangkok" },
  { id: "singapore", city: "Singapore", country: "Singapore", timeZone: "Asia/Singapore" },
  { id: "jakarta", city: "Jakarta", country: "Indonesia", timeZone: "Asia/Jakarta" },
  { id: "hong-kong", city: "Hong Kong", country: "China", timeZone: "Asia/Hong_Kong" },
  { id: "shanghai", city: "Shanghai", country: "China", timeZone: "Asia/Shanghai" },
  { id: "beijing", city: "Beijing", country: "China", timeZone: "Asia/Shanghai" },
  { id: "seoul", city: "Seoul", country: "South Korea", timeZone: "Asia/Seoul" },
  { id: "tokyo", city: "Tokyo", country: "Japan", timeZone: "Asia/Tokyo" },
  { id: "perth", city: "Perth", country: "Australia", timeZone: "Australia/Perth" },
  { id: "sydney", city: "Sydney", country: "Australia", timeZone: "Australia/Sydney" },
  { id: "melbourne", city: "Melbourne", country: "Australia", timeZone: "Australia/Melbourne" },
  { id: "auckland", city: "Auckland", country: "New Zealand", timeZone: "Pacific/Auckland" },
];

export function cityLabel(timeZone: string): { city: string; country: string } {
  const match = WORLD_CITIES.find((entry) => entry.timeZone === timeZone);
  if (match) return { city: match.city, country: match.country };
  const parts = timeZone.split("/");
  return { city: (parts[parts.length - 1] ?? timeZone).replace(/_/g, " "), country: "" };
}

export function worldCityById(id: string): WorldCity | undefined {
  return WORLD_CITIES.find((entry) => entry.id === id);
}

export function filterWorldCities(
  query: string,
  excludeTimeZones: ReadonlySet<string> = new Set()
): WorldCity[] {
  const normalized = query.trim().toLowerCase();
  return WORLD_CITIES.filter((entry) => {
    if (excludeTimeZones.has(entry.timeZone)) return false;
    if (!normalized) return true;
    return `${entry.city} ${entry.country} ${entry.timeZone}`.toLowerCase().includes(normalized);
  });
}

function partsFor(date: Date, timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { timeZone, ...options }).formatToParts(date);
}

export function hoursInTimeZone(date: Date, timeZone: string): number {
  try {
    const parts = partsFor(date, timeZone, { hour: "numeric", hourCycle: "h23" });
    const hour = parts.find((part) => part.type === "hour")?.value;
    return Number(hour ?? 0) % 24;
  } catch {
    return 0;
  }
}

export type WorldClockBand = "day" | "night";

export function clockBandForHour(hour: number): WorldClockBand {
  const normalized = ((hour % 24) + 24) % 24;
  return normalized >= 6 && normalized < 18 ? "day" : "night";
}

export function worldClockBand(date: Date, timeZone: string): WorldClockBand {
  return clockBandForHour(hoursInTimeZone(date, timeZone));
}

export function formatWorldClockTime(date: Date, timeZone: string, hour12: boolean): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12,
    }).format(date);
  } catch {
    return "--:--";
  }
}

export function formatWorldClockDay(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return "";
  }
}

export function localTimeZone(fallback = "UTC"): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || fallback;
  } catch {
    return fallback;
  }
}
