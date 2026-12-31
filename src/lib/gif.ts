// GIFs become animated AVIF: the same picture at a third to half the size. Needs ffmpeg (npm package ffmpeg-static).
// Results are cached in node_modules/.astro/gif; integrations/gif.mjs copies them into the build.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import ffmpeg from 'ffmpeg-static';
import { assetFetchUrl } from './urls';

const CACHE = path.resolve('node_modules/.astro/gif');
const running = new Map<string, Promise<string | null>>();
let queue: Promise<unknown> = Promise.resolve();

const run = (args: string[]) =>
  new Promise<void>((resolve, reject) => {
    const p = spawn(ffmpeg!, ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(err.trim() || `ffmpeg exited with ${code}`))));
  });

async function encode(gifPath: string): Promise<string | null> {
  const src = assetFetchUrl(gifPath);
  const hash = crypto.createHash('sha1').update(gifPath).digest('hex').slice(0, 10);
  const name = `${path.basename(gifPath, path.extname(gifPath))}_${hash}.avif`;
  const out = path.join(CACHE, name);
  const url = `/_astro/gif/${name}`;
  if (existsSync(out)) return url;
  try {
    await fs.mkdir(CACHE, { recursive: true });
    const res = await fetch(src, { headers: { 'X-Forwarded-Proto': 'https' } });
    if (!res.ok) throw new Error(`download failed: ${res.status}`);
    const input = path.join(CACHE, `${hash}.gif`);
    await fs.writeFile(input, Buffer.from(await res.arrayBuffer()));
    const tmp = `${out}.tmp`;
    // 4:4:4 keeps thin colored lines (graphs, CAD) crisp.
    await run(['-i', input, '-an', '-vf', 'format=yuv444p', '-c:v', 'libaom-av1', '-crf', '32', '-b:v', '0', '-cpu-used', '5', '-row-mt', '1', '-loop', '0', '-f', 'avif', tmp]);
    await fs.rename(tmp, out);
    return url;
  } catch (err) {
    console.warn(`[gif] keeping ${gifPath} as a GIF: ${(err as Error).message}`);
    return null;
  }
}

/** URL of the animated AVIF for a GIF in Ghost, or null to keep the GIF (always null in `npm run dev`). */
export function animatedAvif(gifPath: string): Promise<string | null> {
  if (!import.meta.env.PROD || !ffmpeg) return Promise.resolve(null);
  if (!running.has(gifPath)) {
    const job = queue.then(() => encode(gifPath)); // one at a time; each uses all cores
    queue = job;
    running.set(gifPath, job);
  }
  return running.get(gifPath)!;
}
