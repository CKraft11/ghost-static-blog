import { getImage } from 'astro:assets';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { animatedAvif } from './gif';
import { assetFetchUrl, isOptimizable, originalImagePath, parseGhostUrl } from './urls';

export interface ImageSource {
  type: 'image/jxl' | 'image/avif';
  srcset: string;
}

export interface OptimizedImage {
  /** Fallback <img> (WebP, or PNG for logos/icons). */
  src: string;
  srcset?: string;
  width?: number;
  height?: number;
  /** Better formats for <picture>, best first. */
  sources: ImageSource[];
}

const STEPS = [400, 800, 1200, 1600, 2400];
const QUALITY = { webp: 80, avif: 60, png: 90 } as const;

// JPEG XL is encoded after the build by integrations/jxl.mjs; here we only record the files.
const JXL_JOBS = path.resolve('node_modules/.astro/jxl-jobs.jsonl');
// Off by default: at these settings AVIF came out ~15% smaller and closer to the original, and every
// browser that reads JPEG XL reads AVIF too. ENABLE_JXL=1 turns it back on.
const JXL_ENABLED = import.meta.env.PROD && process.env.ENABLE_JXL === '1';

function jxlSrcset(src: string, widths: number[]): string {
  const hash = crypto.createHash('sha1').update(src).digest('hex').slice(0, 12);
  const name = path.basename(new URL(src).pathname).replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '-');
  return widths
    .map((w) => {
      const out = `/_astro/jxl/${name}_${hash}_${w}.jxl`;
      fs.appendFileSync(JXL_JOBS, JSON.stringify({ src, width: w, out }) + '\n');
      return `${out} ${w}w`;
    })
    .join(', ');
}

/**
 * Turn an image URL from Ghost into build-time optimized JXL + AVIF + WebP at several widths.
 * GIFs/SVGs (and anything that fails to process) are served as the original file,
 * which the /content/[...path] route copies into the build.
 */
export async function optimize(
  url: string | null | undefined,
  opts: { maxWidth?: number; width?: number; height?: number; format?: 'webp' | 'png'; modern?: boolean; quality?: number; avifQuality?: number } = {},
): Promise<OptimizedImage | null> {
  if (!url) return null;
  const ref = parseGhostUrl(url);
  if (!ref || ref.kind !== 'asset') return { src: url, sources: [] };
  const path_ = originalImagePath(ref.path);
  if (/\.gif$/i.test(path_)) {
    const avif = await animatedAvif(path_);
    return { src: path_, width: opts.width, height: opts.height, sources: avif ? [{ type: 'image/avif', srcset: avif }] : [] };
  }
  if (!isOptimizable(path_)) return { src: path_, width: opts.width, height: opts.height, sources: [] };

  const src = assetFetchUrl(path_);
  const fallbackFormat = opts.format ?? 'webp';
  const maxWidth = opts.maxWidth ?? 2400;
  try {
    // Natural size: from the HTML attributes when Ghost provided them, otherwise read from the file.
    let natural = { width: opts.width, height: opts.height };
    if (!natural.width || !natural.height) {
      const probe = await getImage({ src, inferSize: true, format: fallbackFormat });
      natural = { width: probe.options.width, height: probe.options.height };
    }
    const top = Math.min(natural.width ?? maxWidth, maxWidth);
    const height = natural.width && natural.height ? Math.round((natural.height * top) / natural.width) : undefined;
    const widths = [...new Set([...STEPS.filter((w) => w < top), top])];

    const variant = (format: 'webp' | 'avif' | 'png') =>
      getImage({ src, format, quality: (format === 'avif' ? opts.avifQuality : opts.quality) ?? QUALITY[format], width: top, height, widths });

    const [fallback, avif] = await Promise.all([
      variant(fallbackFormat),
      opts.modern === false ? null : variant('avif'),
    ]);

    const sources: ImageSource[] = [];
    if (opts.modern !== false) {
      if (JXL_ENABLED) sources.push({ type: 'image/jxl', srcset: jxlSrcset(src, widths) });
      if (avif?.srcSet.attribute) sources.push({ type: 'image/avif', srcset: avif.srcSet.attribute });
    }
    return {
      src: fallback.src,
      srcset: fallback.srcSet.attribute || undefined,
      width: top,
      height,
      sources,
    };
  } catch (err) {
    console.warn(`[images] could not optimize ${path_}: ${(err as Error).message}`);
    return { src: path_, width: opts.width, height: opts.height, sources: [] };
  }
}
