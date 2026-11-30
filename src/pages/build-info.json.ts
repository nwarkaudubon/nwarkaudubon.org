// Build helper for the scheduled rebuild check (.github/workflows/notion-rebuild.yml).
// Served at /build-info.json. It says when the live site was built and the first day its
// date-based content goes stale, so the check can skip a rebuild when nothing has changed.
// Only timestamps: nothing from Notion is published here.
import { getUpcomingTrips } from '../lib/notion';
import { getHomeNews, HOME_MAX_AGE_DAYS } from '../lib/news';

const TIME_ZONE = 'America/Chicago';
const DAY_MS = 24 * 60 * 60 * 1000;

/** "2026-12-05" plus n days. */
const addDays = (ymd: string, n: number) =>
  new Date(Date.parse(ymd.slice(0, 10)) + n * DAY_MS).toISOString().slice(0, 10);

export async function GET() {
  // Set in astro.config.mjs when the build starts (before anything is read from Notion).
  const builtAt = process.env.BUILD_STARTED_AT ?? new Date().toISOString();

  // Days (in Arkansas) when the site would look different without any edits:
  // an upcoming trip becomes past the day after it ends, and a home page news post drops off
  // once it is older than HOME_MAX_AGE_DAYS.
  const dates = [
    ...(await getUpcomingTrips()).map((t) => {
      const lastDay = (t.end ?? t.start).length > 10
        ? new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date(t.end ?? t.start))
        : (t.end ?? t.start);
      return addDays(lastDay, 1);
    }),
    ...(await getHomeNews()).map((p) => addDays(p.data.date.toISOString(), HOME_MAX_AGE_DAYS + 1)),
  ].sort();

  return new Response(JSON.stringify({ builtAt, refreshOn: dates[0] ?? null }, null, 2) + '\n', {
    headers: { 'content-type': 'application/json' },
  });
}
