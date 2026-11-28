import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/*
  Conservation topic pages. Each Markdown file in src/content/conservation/ becomes a page at
  /conservation/<filename>/ and is listed on the Conservation hub.

  Frontmatter:
    title        page title (required)
    description  one line shown on the hub (required)
    order        sort position on the hub, lowest first (optional)
    externalUrl  if set, the hub links straight to this URL and no page is built
*/
const conservation = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/conservation' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number().default(100),
    externalUrl: z.string().url().optional(),
    // Optional featured image (a file in public/, e.g. /images/conservation/x.jpg)
    image: z.string().optional(),
    imageAlt: z.string().default(''),
    imageCredit: z.string().optional(),
  }),
});

/*
  Archive: content we keep but don't promote. Each Markdown file in src/content/archive/
  becomes a page at /archive/<filename>/ and is listed on /archive/ (linked from the footer
  only, never the main nav or the Conservation hub). Archived pages show a banner and are
  hidden from search engines.

  To archive a page: move its Markdown file into src/content/archive/ and add the fields below.

  Frontmatter:
    title        page title (required)
    summary      one line shown on the archive list (required)
    category     groups items on the archive list, e.g. "Programs", "Photos" (default "Other")
    year         year the content is from, used for sorting (optional)
    archivedOn   date it was archived, YYYY-MM-DD (required)
    reason       why it was archived, for future volunteers (required)
    originalUrl  its old address on the previous site, e.g. /binocular-project.htm (optional;
                 used to build redirects at cutover)
    indexable    set true to allow search engines to list it (default false)
*/
const archive = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/archive' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    category: z.string().default('Other'),
    year: z.number().optional(),
    archivedOn: z.coerce.date(),
    reason: z.string(),
    originalUrl: z.string().optional(),
    indexable: z.boolean().default(false),
  }),
});

/*
  News: short Markdown posts. Each file in src/content/news/ becomes a page at /news/<filename>/
  and is listed newest first on /news/. To post: copy src/content/news/_TEMPLATE.md to a new
  file (e.g. chimney-swift-tower.md), fill it in, then commit and rebuild. The filename becomes
  the web address, so choose it once and don't rename it.

  Home page: shows the newest post, plus any post marked `featured: true`. Nothing older than
  90 days is shown on the home page, however it's flagged (see src/lib/news.ts).

  Frontmatter:
    title        headline (required)
    date         YYYY-MM-DD (required); posts are sorted by this
    author       byline shown next to the date, e.g. "Taylor Long" (optional)
    summary      one line shown under the headline on the news list and for featured posts (optional)
    featured     true to also show it on the home page for up to 90 days (default false)
    draft        true to keep it off the live site; it still appears in `npm run dev` (default false)
    image        optional image at the top of the post, a file in public/ (e.g. /images/news/x.jpg)
    imageAlt     alt text for the image (describe the photo)
    imageCredit  optional photo credit
*/
const news = defineCollection({
  // Files starting with "_" (like _TEMPLATE.md) are not posts.
  loader: glob({ pattern: ['**/*.md', '!**/_*'], base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    author: z.string().optional(),
    summary: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    image: z.string().optional(),
    imageAlt: z.string().default(''),
    imageCredit: z.string().optional(),
  }),
});

export const collections = { conservation, archive, news };
