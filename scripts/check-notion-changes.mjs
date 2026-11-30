// Decides whether the live site needs a rebuild. Run by .github/workflows/notion-rebuild.yml
// (locally: npm run notion:check). Rebuild when any of these is true:
//   - the live site has no /build-info.json yet (or it can't be read)
//   - a date-based change is due (a trip has ended, or a news post ages off the home page)
//   - anything shared with the Notion connection was edited since the last build
// Writes rebuild=true|false to $GITHUB_OUTPUT when it is set.
//
// The repo and its Actions logs are public, so this only ever prints timestamps, never page
// titles or contents (RSVP rows carry people's names).

import { appendFileSync } from 'node:fs';

const SITE_URL = process.env.SITE_URL ?? 'https://nwarkaudubon.org';
const NOTION_BASE = process.env.NOTION_API_BASE ?? 'https://api.notion.com/v1';
const TIME_ZONE = 'America/Chicago';
// Notion rounds edit times down to the minute, and an edit can land while a build is reading
// Notion. Looking a few minutes back costs at most one extra rebuild and never misses an edit.
const OVERLAP_MS = 5 * 60 * 1000;

/** The schedule lists each check twice (CDT and CST). Returns false for the copy that doesn't
 *  match today's offset, so each check runs once a day all year. */
function isRightHalfOfYear() {
  const schedule = process.env.SCHEDULE;
  if (!schedule) return true; // manual run
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, timeZoneName: 'shortOffset' })
    .formatToParts(new Date())
    .find((p) => p.type === 'timeZoneName').value; // "GMT-5" or "GMT-6"
  const wanted = schedule === process.env.SCHEDULE_CDT ? 'GMT-5' : 'GMT-6';
  return offset === wanted;
}

async function lastBuild() {
  try {
    const res = await fetch(`${SITE_URL}/build-info.json?t=${Date.now()}`, { headers: { 'cache-control': 'no-cache' } });
    if (!res.ok) return null;
    const info = await res.json();
    return Number.isNaN(Date.parse(info.builtAt)) ? null : info;
  } catch {
    return null;
  }
}

/** The most recent edit time of anything the Notion connection can see. */
async function lastNotionEdit() {
  const token = process.env.NOTION_TOKEN;
  if (!token) throw new Error('NOTION_TOKEN is not set.');
  const res = await fetch(`${NOTION_BASE}/search`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sort: { timestamp: 'last_edited_time', direction: 'descending' }, page_size: 1 }),
  });
  if (!res.ok) throw new Error(`Notion API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return data.results[0]?.last_edited_time ?? null;
}

async function decide() {
  if (process.env.FORCE === 'true') return [true, 'Rebuild requested by hand.'];

  const build = await lastBuild();
  if (!build) return [true, `No readable ${SITE_URL}/build-info.json, so rebuilding to be safe.`];
  console.log(`Live site built at ${build.builtAt}; date-based refresh due ${build.refreshOn ?? 'never'}.`);

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());
  if (build.refreshOn && today >= build.refreshOn) {
    return [true, `Date-based refresh due (${build.refreshOn}): a trip has ended or a news post aged off the home page.`];
  }

  const edited = await lastNotionEdit();
  console.log(`Latest Notion edit: ${edited ?? 'none found'}.`);
  if (edited && Date.parse(edited) >= Date.parse(build.builtAt) - OVERLAP_MS) {
    return [true, 'Notion has edits since the last build.'];
  }
  return [false, 'Nothing changed since the last build.'];
}

if (!isRightHalfOfYear()) {
  console.log('Skipping: this is the duplicate schedule entry for the other half of the year (DST).');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'rebuild=false\n');
} else {
  const [rebuild, reason] = await decide();
  console.log(`${rebuild ? 'REBUILD' : 'SKIP'}: ${reason}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `rebuild=${rebuild}\n`);
}
