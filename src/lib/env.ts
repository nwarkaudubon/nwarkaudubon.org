// Which kind of build is this?
//
// On Netlify, CONTEXT is "production" for the live site (main branch), "branch-deploy" for a
// separate branch such as `develop`, and "deploy-preview" for pull requests. Anything that is
// not production is a preview: it shows draft news posts, carries a "preview" notice, and asks
// search engines not to list it. `npm run dev` also shows drafts.
const context = process.env.CONTEXT ?? '';

export const isPreview = context === 'branch-deploy' || context === 'deploy-preview';

/** Draft posts are visible only in `npm run dev` and in preview deploys, never on the live site. */
export const showDrafts: boolean = Boolean(import.meta.env.DEV) || isPreview;
