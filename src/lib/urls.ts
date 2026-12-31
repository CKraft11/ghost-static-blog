import { ghostOrigin } from './ghost';

// Hosts Ghost has used for its own URLs over time. Links to these become site-relative,
// and files under /content/ are downloaded into the build.
const GHOST_HOSTS = new Set([
  new URL(ghostOrigin).host,
  'ghost.cadenkraft.com',
  'helium:2368',
  'localhost:2368',
  '10.0.0.222:2368',
]);
const SITE_HOSTS = new Set(['cadenkraft.com', 'www.cadenkraft.com']);
const ASSET_PATH = /^\/content\/(images|files|media)\//;

export type GhostRef =
  | { kind: 'asset'; path: string } // a file Ghost serves (images, files, media)
  | { kind: 'link'; path: string }; // a page on this site

/** Classify a URL found in Ghost content. Returns null for external URLs. */
export function parseGhostUrl(raw: string | null | undefined): GhostRef | null {
  if (!raw) return null;
  let path: string;
  let ghostHost = false;
  if (raw.startsWith('__GHOST_URL__')) {
    path = raw.slice('__GHOST_URL__'.length) || '/';
    ghostHost = true;
  } else if (raw.startsWith('/') && !raw.startsWith('//')) {
    path = raw;
  } else {
    let u: URL;
    try {
      u = new URL(raw);
    } catch {
      return null;
    }
    if (GHOST_HOSTS.has(u.host)) ghostHost = true;
    else if (!SITE_HOSTS.has(u.hostname)) return null;
    path = u.pathname + u.search + u.hash;
  }
  const pathname = path.split(/[?#]/)[0];
  if (ASSET_PATH.test(pathname)) return { kind: 'asset', path: decodeURI(pathname) };
  if (ghostHost && pathname.startsWith('/ghost/')) return null;
  return { kind: 'link', path };
}

/** Ghost's resized variants (/content/images/size/w600/...) -> the original upload. */
export const originalImagePath = (path: string) =>
  path.replace(/^\/content\/images\/size\/[^/]+\/(format\/[^/]+\/)?/, '/content/images/');

export const assetFetchUrl = (path: string) => ghostOrigin + encodeURI(path);

// Ghost saves some bookmark thumbnails without a file extension; those are images too.
const OPTIMIZABLE = /\.(jpe?g|png|webp|avif|tiff?)$|^\/content\/images\/(.*\/)?[^/.]+$/i;
export const isOptimizable = (path: string) => OPTIMIZABLE.test(path);

/** Remove the `?ref=<ghost host>` Ghost appends to outbound links. */
export function cleanOutboundLink(raw: string): string {
  try {
    const u = new URL(raw);
    const ref = u.searchParams.get('ref');
    if (ref && (GHOST_HOSTS.has(ref) || ref === 'helium' || SITE_HOSTS.has(ref))) {
      u.searchParams.delete('ref');
      return u.toString();
    }
  } catch {
    /* not absolute */
  }
  return raw;
}
