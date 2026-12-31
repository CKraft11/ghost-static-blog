// Copies the animated AVIFs made by src/lib/gif.ts into the build.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE = path.resolve('node_modules/.astro/gif');

export default function gif() {
  return {
    name: 'gif',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        if (!existsSync(CACHE)) return;
        const out = path.join(fileURLToPath(dir), '_astro/gif');
        await fs.mkdir(out, { recursive: true });
        for (const f of await fs.readdir(CACHE)) if (f.endsWith('.avif')) await fs.copyFile(path.join(CACHE, f), path.join(out, f));
      },
    },
  };
}
