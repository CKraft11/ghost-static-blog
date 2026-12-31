# cadenkraft.com

Static portfolio site built with [Astro](https://astro.build). Content comes from Ghost,
which works purely as the writing app; the site is hosted on Cloudflare Pages.

```
Ghost admin ──publish──▶ "Site changed" webhook ──▶ Cloudflare Pages deploy hook
                                                      │  npm run build
                                                      │  (reads the Ghost Content API,
                                                      │   downloads + optimizes images)
                                                      ▼
                                                cadenkraft.com
```

## Writing (no code needed)

Everything is edited in Ghost admin at https://ghost.cadenkraft.com/ghost/ (tailnet only).
Publishing or updating anything triggers a rebuild; the live site updates in a few minutes.

| What                     | Where in Ghost                                                                 |
| ------------------------ | ------------------------------------------------------------------------------ |
| Posts                    | Posts                                                                          |
| About / Resume / etc.    | Pages (each page is served at `/<slug>/`)                                      |
| Home page hero           | Page with slug `home`: title/text and feature image                            |
| Work experience cards    | Pages tagged `#experience`: title = job, feature image = logo (alt = company), excerpt = description, image caption = dates, publish date = order |
| Navigation, footer links | Settings → Navigation                                                           |
| Site title, description, logo, icon, accent color | Settings → General / Design                           |

Social links and the Google Analytics ID live in `src/site.config.ts`.

Ghost features the site supports: images (incl. wide/full width), galleries, bookmarks,
YouTube and other embeds, file downloads, callouts, code blocks (highlighted at build),
`$$…$$` math (rendered with KaTeX at build) and HTML cards (e.g. the giscus comments and
the Formspree contact form).

## Developing and trying redesigns

Needs Node 24 (`.node-version`) and access to Ghost (on the tailnet).

```bash
cp .env.example .env     # then paste the Content API key from
                         # Ghost → Settings → Integrations → "Astro site"
npm install
npm run dev              # http://localhost:4321, live-reloads on code changes
```

`npm run dev` reads live content from Ghost, so drafts you publish show up after a
refresh. For a redesign, work on a branch: every pushed branch gets its own Cloudflare
Pages preview URL (`<branch>.<project>.pages.dev`) without touching the live site.

`npm run build && npm run preview` gives the exact production output.

### Where things are

```
src/
  site.config.ts          social links, analytics, posts per page
  styles/global.css       all styling (design tokens at the top)
  layouts/Layout.astro    <head>, header, footer, background
  components/             Header, Footer, PostCard, Article, ExperienceCarousel, Picture
  pages/                  routes: /, /posts/, /<slug>/, /tag/<slug>/, /author/<slug>/, /rss.xml
  lib/ghost.ts            Ghost Content API client
  lib/content.ts          turns Ghost HTML into site HTML (images, links, code, math)
  lib/images.ts           build-time image optimization
integrations/jxl.mjs      optional JPEG XL encoding after the build (off by default)
src/lib/gif.ts            GIF -> animated AVIF with ffmpeg
public/content/renders/   interactive KeyShot 360° renders embedded in posts
public/ntpixie-clock/     live three.js nixie clock, already built. Source and notes: /helium/files/Projects/Electronics/
                          Nixie Tube Clock/render/website. It stands in for the old KeyShot one (`REMADE` in content.ts)
```

### Images

Every image from Ghost is downloaded at build time and served from the site itself in two
formats via `<picture>`: AVIF and WebP, at several widths. Browsers pick the best
one they support. SVGs, PDFs and other files are copied as-is.
Optimized images are cached in `node_modules/.astro/`, so rebuilds only process new images.
JPEG XL is off: in tests AVIF was ~15% smaller and closer to the original. `ENABLE_JXL=1` turns it back on.
GIFs become animated AVIF, a third to half the size.

## Cloudflare Pages settings

- Build command: `npm run build`, output directory: `dist`
- Environment variables: `GHOST_URL` (the tunnel hostname that exposes the Content API),
  `GHOST_CONTENT_KEY`
- Node version comes from `.node-version`

## Theme

Ruled, dense and fast, like a data sheet. No animation, and only three small scripts of its own:
one preloads hovered links in Safari and Firefox (other browsers do it natively), one enlarges a clicked photo
(`src/components/Zoom.astro`), one keeps the Comments link in the sidebar on target while the comments load.
Everything is `src/styles/global.css` plus the components.

- Each topic has a pastel: `TOPIC_COLORS` in `src/site.config.ts`. It is used only for tags and project
  numbers; a number takes its project's most specific topic (`color` in `src/lib/facts.ts`).
- Project numbers, word counts, figure counts, the project table and the timeline are computed from Ghost in `src/lib/facts.ts`.
- The home page introduction comes from the Ghost page with slug `home` (first h2 = name, first h3 = job title).

## Writing posts

- Heading 2 for main sections, Heading 3 for parts of a section. The post title is the only Heading 1.
- Don't add dividers around headings: the theme draws the line under every Heading 2.
- Callouts: the emoji becomes a label. Warning signs (⚠️ ❗ 🚨 🛑 ⛔ 🔥) show "Warning", any other shows "Note", none shows no label.
- Code blocks: set the language in Ghost to get highlighting. The bar on top shows that language and the line count. Colors are in `src/lib/code-theme.ts`.
- Math: `$x$` inside a sentence, `$$x$$` on its own line.

## Comments

The giscus embed lives in each Ghost post. `DISCUSSIONS` in `src/site.config.ts` pins a post to a GitHub
discussion number, so giscus can't lose the thread and start an empty one. After a new post gets its first
comment, add its number there. giscus refuses to load on localhost, so check comments on the live site.
Its look comes from `src/pages/giscus.css.ts`; the build points every embed at it, whatever theme the Ghost card says.
