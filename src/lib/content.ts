// Turns the HTML Ghost stores for a post into HTML for the static site:
//   - images are optimized at build time (WebP + srcset)
//   - Ghost files/media are copied into the build (see src/pages/content/[...path].ts)
//   - links to Ghost become site-relative
//   - $$...$$ and $...$ math is rendered with KaTeX, code blocks are highlighted with Shiki
import { parse, HTMLElement } from 'node-html-parser';
import katex from 'katex';
import { codeToHtml, bundledLanguages, bundledLanguagesInfo } from 'shiki';
import { codeTheme } from './code-theme';
import { optimize } from './images';
import { cleanOutboundLink, isOptimizable, originalImagePath, parseGhostUrl } from './urls';
import { DISCUSSIONS, SITE, TOPIC_COLORS } from '../site.config';
import type { Post, Settings } from './ghost';

const URL_ATTRS = ['href', 'src', 'poster', 'data-src'];

// The text column is 772px at most. Phones ask for 62% of their real width: they have 3 pixels per point,
// and about 2 is all the eye can use, for less than half the download.
const COLUMN = 772;
const imageSizes = (share = 1) =>
  `(min-width: 1060px) ${Math.round(COLUMN * share)}px, (min-width: 680px) ${Math.round(94 * share)}vw, ${Math.round(62 * share)}vw`;

/** Paths under /content/ that must be copied from Ghost (everything not turned into an optimized image). */
export function collectMirrorPaths(html: string | null): string[] {
  if (!html) return [];
  const out: string[] = [];
  for (const el of parse(html).querySelectorAll('*')) {
    for (const attr of URL_ATTRS) {
      const ref = parseGhostUrl(el.getAttribute(attr));
      if (ref?.kind !== 'asset') continue;
      const isImgSrc = el.tagName === 'IMG' && attr === 'src';
      const path = isImgSrc ? originalImagePath(ref.path) : ref.path;
      if (isImgSrc && isOptimizable(path)) continue;
      out.push(path);
    }
  }
  return out;
}

export function mirrorPathsForImage(url: string | null | undefined): string[] {
  const ref = parseGhostUrl(url);
  if (ref?.kind !== 'asset') return [];
  const path = originalImagePath(ref.path);
  return isOptimizable(path) ? [] : [path];
}

function sizesFor(img: HTMLElement): string {
  const row = img.closest('.kg-gallery-row');
  if (!row) return imageSizes();
  // Gallery rows share the width by aspect ratio (see sizeGalleries).
  const ratio = (el: HTMLElement) => Number(el.getAttribute('width')) / Number(el.getAttribute('height')) || 1;
  return imageSizes(ratio(img) / row.querySelectorAll('img').reduce((sum, el) => sum + ratio(el), 0));
}

async function processImages(root: HTMLElement) {
  await Promise.all(
    root.querySelectorAll('img').map(async (img) => {
      const defaultSizes = sizesFor(img); // before the first await: the row is still untouched
      const src = img.getAttribute('src');
      const ref = parseGhostUrl(src);
      if (ref?.kind !== 'asset') return;
      const width = Number(img.getAttribute('width')) || undefined;
      const height = Number(img.getAttribute('height')) || undefined;
      const isIcon = img.classList.contains('kg-bookmark-icon');
      // A small width is usually a display size set in Ghost, not the file's: read the real one, but show it that small.
      const small = !isIcon && width && width < 600;
      const opt = await optimize(src, { ...(small ? {} : { width, height }), maxWidth: isIcon ? 64 : 2400, modern: !isIcon });
      if (!opt) return;
      const sizes = small ? `(min-width: 680px) ${width}px, ${Math.round(width * 0.66)}px` : defaultSizes;
      img.setAttribute('src', opt.src);
      if (opt.srcset) {
        img.setAttribute('srcset', opt.srcset);
        img.setAttribute('sizes', sizes);
      } else {
        img.removeAttribute('srcset');
        img.removeAttribute('sizes');
      }
      if (!small && opt.width && opt.height) {
        img.setAttribute('width', String(opt.width));
        img.setAttribute('height', String(opt.height));
      }
      img.setAttribute('loading', 'lazy');
      img.setAttribute('decoding', 'async');
      let html = img.toString();
      if (opt.sources.length) {
        // <picture>: JPEG XL, then AVIF, then the WebP <img> above.
        const sources = opt.sources
          .map((s) => `<source type="${s.type}" srcset="${s.srcset}" sizes="${sizes}">`)
          .join('');
        html = `<picture>${sources}${html}</picture>`;
        // If a browser can't play the animated AVIF, drop it and show the GIF.
        if (/\.gif$/i.test(opt.src)) html = html.replace('<img ', '<img onerror="this.onerror=null;this.previousElementSibling.remove()" ');
      }
      // Clicking a photo enlarges it (Zoom.astro); without scripts the link opens the full-size file.
      // GIFs are small files served as they are, so those may grow to twice their size.
      const scale = /\.gif$/i.test(opt.src) ? 2 : 1;
      const [w, h] = [opt.width ?? width, opt.height ?? height];
      if (w && h && !isIcon && !img.closest('a')) {
        const full = scale === 2 && opt.sources[0] ? opt.sources[0].srcset : opt.src;
        html = `<a class="full" href="${full}" data-width="${w * scale}" data-height="${h * scale}">${html}</a>`;
      }
      img.replaceWith(parse(html));
    }),
  );
}

function rewriteLinks(root: HTMLElement) {
  for (const el of root.querySelectorAll('*')) {
    for (const attr of URL_ATTRS) {
      if (el.tagName === 'IMG' && attr === 'src') continue; // handled by processImages
      const value = el.getAttribute(attr);
      if (!value) continue;
      const ref = parseGhostUrl(value);
      if (ref) el.setAttribute(attr, ref.kind === 'link' ? stripRef(ref.path) : ref.path);
      else if (attr === 'href') el.setAttribute(attr, cleanOutboundLink(value));
    }
    if (el.tagName === 'SOURCE' || el.tagName === 'IMG') {
      // Ghost's own resized variants are not copied; processImages sets a fresh srcset.
      const srcset = el.getAttribute('srcset');
      if (srcset && /\/content\/images\//.test(srcset) && el.tagName === 'SOURCE') el.removeAttribute('srcset');
    }
  }
}

/** Ghost tags links with ?ref=<its own host>; drop that on links within the site. */
function stripRef(path: string): string {
  const u = new URL(path, 'https://x.invalid');
  u.searchParams.delete('ref');
  return u.pathname + u.search + u.hash;
}

const LANG_ALIASES: Record<string, string> = { yml: 'yaml', docker: 'dockerfile', sh: 'bash', shell: 'bash' };

/** "python" -> "Python", "yaml" -> "YAML", "bash" -> "Shell" */
const langName = (lang: string) =>
  bundledLanguagesInfo.find((l) => l.id === lang || l.aliases?.includes(lang))?.name ?? 'Text';

/** Color each code block and put a bar with its language and length on top. */
async function highlightCode(root: HTMLElement) {
  await Promise.all(
    root.querySelectorAll('pre > code').map(async (code) => {
      const cls = code.getAttribute('class') ?? '';
      const raw = (cls.match(/language-([\w-]+)/)?.[1] ?? 'text').toLowerCase();
      const lang = LANG_ALIASES[raw] ?? raw;
      const known = lang in bundledLanguages;
      const html = await codeToHtml(code.textContent, { lang: known ? lang : 'text', theme: codeTheme });
      const lines = code.textContent.trimEnd().split('\n').length;
      const bar = `<div class="code__bar"><b>${langName(lang)}</b><span>${lines} line${lines === 1 ? '' : 's'}</span></div>`;
      code.parentNode.replaceWith(parse(`<div class="code">${bar}${html}</div>`));
    }),
  );
}

function decodeEntities(s: string) {
  return s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, '&');
}

/** `$x$` is math, "$30 for four $30 computers" is not: no spaces inside the dollars, and it must look like math. */
const INLINE_MATH = /\$(?!\s)([^$<>\n]+?)(?<!\s)\$(?!\d)/g;
const looksLikeMath = (tex: string) => /^[a-zA-Z]$|[\\^_=(){}]/.test(tex);

/** Render $$...$$ (display) and $...$ or \(...\) (inline) math, skipping <pre>, <code>, <script> and tags. */
export function renderMath(html: string): string {
  return html
    .split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<script[\s\S]*?<\/script>)/i)
    .map((part, i) => {
      if (i % 2 === 1) return part;
      return part
        .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) =>
          katex.renderToString(decodeEntities(tex), { displayMode: true, throwOnError: false }),
        )
        .replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) =>
          katex.renderToString(decodeEntities(tex), { displayMode: false, throwOnError: false }),
        )
        .replace(INLINE_MATH, (all, tex) =>
          looksLikeMath(tex) ? katex.renderToString(decodeEntities(tex), { displayMode: false, throwOnError: false }) : all,
        );
    })
    .join('');
}

/** Old KeyShot viewers that have been redone in three.js. The Ghost card can keep the old address. */
const REMADE: Record<string, { src: string; shape: string; title: string }> = {
  '/content/renders/nixie_render.html': {
    // Astro's dev server only opens folders in public/ by their full address.
    src: import.meta.env.DEV ? '/ntpixie-clock/index.html' : '/ntpixie-clock/',
    shape: '1600 / 1092',
    title: 'Live 3D model of the NTPixie nixie tube clock',
  },
};

/** Every embed becomes a plain full-width frame: YouTube cards, and iframes pasted into HTML cards with their own sizes. */
function tagEmbeds(root: HTMLElement) {
  for (const iframe of root.querySelectorAll('iframe')) {
    iframe.setAttribute('loading', 'lazy'); // 3D viewers and videos are megabytes; wait until they are near
    // "Responsive" wrapper: a zero-height box whose padding sets the shape.
    const wrap = iframe.parentNode as HTMLElement | null;
    const padding = wrap?.getAttribute?.('style')?.match(/padding-bottom:\s*([\d.]+)%/)?.[1];
    const w = Number(iframe.getAttribute('width'));
    const h = Number(iframe.getAttribute('height'));
    iframe.removeAttribute('style');
    iframe.removeAttribute('width');
    if (padding) iframe.setAttribute('style', `aspect-ratio: 100 / ${padding};`);
    else if (w && h) iframe.setAttribute('style', `aspect-ratio: ${w} / ${h};`);
    else continue; // fixed height, such as height="500"
    iframe.removeAttribute('height');
    if (!padding || !wrap) continue;
    const outer = wrap.parentNode as HTMLElement | null;
    const target = /max-height/.test(outer?.getAttribute?.('style') ?? '') ? outer! : wrap;
    target.replaceWith(iframe);
  }
  for (const iframe of root.querySelectorAll('iframe')) {
    const remade = REMADE[iframe.getAttribute('src') ?? ''];
    if (!remade) continue;
    iframe.setAttribute('src', remade.src);
    iframe.setAttribute('title', remade.title);
    iframe.setAttribute('style', `aspect-ratio: ${remade.shape}; background: #050201;`);
  }
}

/** Share each gallery row by aspect ratio, so its images line up at the same height. */
function sizeGalleries(root: HTMLElement) {
  for (const cell of root.querySelectorAll('.kg-gallery-image')) {
    const img = cell.querySelector('img');
    const w = Number(img?.getAttribute('width'));
    const h = Number(img?.getAttribute('height'));
    if (w && h) cell.setAttribute('style', `flex: ${(w / h).toFixed(4)} 1 0%;`);
  }
}

/** Some bookmark images live on other sites and disappear over time: drop those instead of showing a broken image. */
function guardBookmarks(root: HTMLElement) {
  for (const img of root.querySelectorAll('.kg-bookmark-card img')) {
    const src = img.getAttribute('src') ?? '';
    if (!/^https?:/.test(src)) continue;
    const thumb = img.closest('.kg-bookmark-thumbnail');
    const drop = thumb ? "this.closest('.kg-bookmark-thumbnail').remove()" : 'this.remove()';
    img.setAttribute('src', src.replace(/^http:/, 'https:'));
    img.setAttribute('onerror', drop);
    if (thumb) img.setAttribute('onload', `if(this.naturalWidth<48)${drop}`); // spacer images
  }
}

/** Callouts get a word instead of the emoji picked in Ghost. One without an emoji gets no label. */
const WARNING = /[\u26a0\u2757\u203c\u26d4\u{1f6a8}\u{1f6d1}\u{1f525}]/u;
function labelCallouts(root: HTMLElement) {
  for (const el of root.querySelectorAll('.kg-callout-emoji')) {
    const [label, topic] = WARNING.test(el.textContent) ? ['Warning', 'motors'] : ['Note', 'coding'];
    el.replaceWith(`<div class="callout__label" style="--c:${TOPIC_COLORS[topic]}">${label}</div>`);
  }
}

/** Use the site's comment theme, and pin comments to a known GitHub discussion instead of letting giscus search by page path. */
function pinComments(root: HTMLElement, slug?: string) {
  const number = slug && DISCUSSIONS[slug];
  for (const script of root.querySelectorAll('script[src*="giscus.app"]')) {
    script.setAttribute('data-theme', `${SITE.url}/giscus.css`);
    script.insertAdjacentHTML('beforebegin', '<div id="comments"></div>'); // the sidebar links here
    script.setAttribute('data-loading', 'lazy');
    if (!number) continue;
    script.setAttribute('data-mapping', 'number');
    script.setAttribute('data-term', String(number));
  }
}

export async function renderContent(html: string | null, slug?: string): Promise<string> {
  if (!html) return '';
  // By default the parser treats <pre> as plain text, which would hide the code from the highlighter; leave it off this list.
  const root = parse(html, { comment: true, blockTextElements: { script: true, noscript: true, style: true } });
  rewriteLinks(root);
  await processImages(root);
  await highlightCode(root);
  tagEmbeds(root);
  sizeGalleries(root);
  guardBookmarks(root);
  labelCallouts(root);
  pinComments(root, slug);
  return renderMath(root.toString());
}

/** All /content/ files a set of posts/pages/settings needs copied from Ghost. */
export function mirrorPathsFor(items: Post[], settings: Settings): string[] {
  const paths = new Set<string>();
  for (const p of items) {
    collectMirrorPaths(p.html).forEach((x) => paths.add(x));
    [p.feature_image, p.og_image].flatMap(mirrorPathsForImage).forEach((x) => paths.add(x));
  }
  [settings.logo, settings.icon, settings.og_image].flatMap(mirrorPathsForImage).forEach((x) => paths.add(x));
  return [...paths];
}
