export function shouldEnableAnalytics(
  env: Record<string, string | undefined> = process.env
): boolean {
  return env.VERCEL === "1";
}
