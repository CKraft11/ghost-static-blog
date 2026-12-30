// Astro integration: JPEG XL versions of content images.
//
// Astro's image pipeline (sharp) writes WebP and AVIF, but sharp's prebuilt binaries
// can't encode JPEG XL. While pages render, src/lib/images.ts records every JXL file
// it referenced in a job list; after the build this encodes them with a WASM encoder
// on worker threads. Results are cached in node_modules/.astro/jxl, so a rebuild only
// encodes new images.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

export const JOBS_FILE = path.resolve('node_modules/.astro/jxl-jobs.jsonl');
const CACHE_DIR = path.resolve('node_modules/.astro/jxl');
const QUALITY = 75;
const EFFORT = 3; // 3 is ~4-6x faster than the default 7 for a few % larger files

export default function jxl() {
  return {
    name: 'jxl',
    hooks: {
      'astro:build:start': async () => {
        await fs.mkdir(path.dirname(JOBS_FILE), { recursive: true });
        await fs.writeFile(JOBS_FILE, '');
      },
      'astro:build:done': async ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const lines = existsSync(JOBS_FILE) ? (await fs.readFile(JOBS_FILE, 'utf8')).split('\n').filter(Boolean) : [];
        const jobs = [...new Map(lines.map((l) => JSON.parse(l)).map((j) => [j.out, j])).values()];
        if (!jobs.length) return;
        await fs.mkdir(path.join(CACHE_DIR, 'src'), { recursive: true });

        const started = Date.now();
        const todo = [];
        for (const job of jobs) {
          const cached = path.join(CACHE_DIR, path.basename(job.out));
          if (existsSync(cached)) await copyOut(cached, outDir, job.out);
          else todo.push(job);
        }
        logger.info(`${jobs.length} JPEG XL images, ${jobs.length - todo.length} cached, encoding ${todo.length}`);
        if (!todo.length) return;

        // Download each original once.
        const originals = new Map();
        await Promise.all(
          [...new Set(todo.map((j) => j.src))].map(async (src) => {
            const file = path.join(CACHE_DIR, 'src', crypto.createHash('sha1').update(src).digest('hex'));
            if (!existsSync(file)) {
              const res = await fetch(src, { headers: { 'X-Forwarded-Proto': 'https' } });
              if (!res.ok) throw new Error(`jxl: could not download ${src}: ${res.status}`);
              await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
            }
            originals.set(src, file);
          }),
        );

        const threads = Math.max(1, Math.min(os.availableParallelism?.() ?? os.cpus().length, 8) - 1);
        const workers = Array.from({ length: threads }, () => new Worker(new URL('./jxl-worker.mjs', import.meta.url)));
        let next = 0;
        let failed = 0;
        await Promise.all(
          workers.map(async (worker) => {
            while (next < todo.length) {
              const job = todo[next++];
              const result = await new Promise((resolve) => {
                worker.once('message', resolve);
                worker.postMessage({ id: job.out, input: originals.get(job.src), width: job.width, quality: QUALITY, effort: EFFORT });
              });
              if (!result.ok) {
                failed++;
                logger.warn(`could not encode ${job.out}: ${result.error}`);
                continue;
              }
              const cached = path.join(CACHE_DIR, path.basename(job.out));
              await fs.writeFile(cached, result.buffer);
              await copyOut(cached, outDir, job.out);
            }
          }),
        );
        await Promise.all(workers.map((w) => w.terminate()));
        if (failed) throw new Error(`${failed} JPEG XL images failed to encode`);
        logger.info(`encoded ${todo.length} JPEG XL images in ${((Date.now() - started) / 1000).toFixed(1)}s on ${threads} threads`);
      },
    },
  };
}

async function copyOut(cached, outDir, out) {
  const dest = path.join(outDir, out);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(cached, dest);
}
