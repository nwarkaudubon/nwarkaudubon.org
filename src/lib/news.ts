// News posts (Markdown in src/content/news/). See src/content.config.ts for the fields.
import { getCollection, type CollectionEntry } from 'astro:content';
import { showDrafts } from './env';

export type NewsPost = CollectionEntry<'news'>;

const TIME_ZONE = 'America/Chicago';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Posts older than this never show on the home page, even the newest or a featured one. */
export const HOME_MAX_AGE_DAYS = 90;

/** All posts, newest first. Drafts are hidden on the live site; shown in `npm run dev` and in preview deploys. */
export async function getNews(): Promise<NewsPost[]> {
  const posts = await getCollection('news', ({ data }) => showDrafts || !data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/**
 * For the home page: the newest post, plus any featured posts, all within the last 90 days
 * (newest first). Drafts are included only where drafts are shown (dev and preview deploys), so
 * a board member can see how a featured draft will look on the home page. Empty if nothing is
 * recent enough.
 */
export async function getHomeNews(): Promise<NewsPost[]> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());
  const todayMs = Date.parse(today); // midnight UTC of today's date in Arkansas
  const recent = (await getNews()).filter(
    (p) => (todayMs - p.data.date.getTime()) / DAY_MS <= HOME_MAX_AGE_DAYS,
  );
  // `recent` is newest first, so the first one is the newest post overall (if it's recent at all).
  return recent.filter((p, i) => i === 0 || p.data.featured);
}

/** "November 27, 2026". Dates are plain calendar days, so no time zone shifting. */
export const formatNewsDate = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** "2026-11-27", for <time datetime>. */
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
