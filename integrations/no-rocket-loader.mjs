// Cloudflare's Rocket Loader rewrites <script> tags and runs them late through its own
// loader, which is unreliable with ES modules. data-cfasync="false" opts a tag out.
// The attribute has to come before src, so it is added to the built HTML here.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export default function noRocketLoader() {
  return {
    name: 'no-rocket-loader',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir);
        for (const file of await fs.readdir(root, { recursive: true })) {
          // content/ holds files copied as-is from Ghost and the KeyShot renders
          if (!file.endsWith('.html') || file.startsWith('content/')) continue;
          const html = await fs.readFile(path.join(root, file), 'utf8');
          await fs.writeFile(path.join(root, file), html.replace(/<script(?=[\s>])/g, '<script data-cfasync="false"'));
        }
      },
    },
  };
}
