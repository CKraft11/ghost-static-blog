import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import jxl from './integrations/jxl.mjs';
import gif from './integrations/gif.mjs';
import noRocketLoader from './integrations/no-rocket-loader.mjs';
import { loadEnv } from 'vite';

const env = { ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''), ...process.env };
const ghostHost = new URL(env.GHOST_URL || 'https://ghost.cadenkraft.com').hostname;

export default defineConfig({
  // Lets `npm run dev` and `npm run preview` be opened by the server's name, not only its IP address.
  server: { allowedHosts: ['helium'] },
  site: 'https://cadenkraft.com',
  trailingSlash: 'always',
  integrations: [sitemap(), jxl(), gif(), noRocketLoader()],
  image: {
    // Images referenced in Ghost content are downloaded and optimized at build time,
    // so the public site never loads anything from the Ghost server.
    domains: [ghostHost],
    service: {
      entrypoint: 'astro/assets/services/sharp',
      // AVIF effort 2 encodes ~7x faster than the default (4) for ~15% larger files,
      // which keeps a cold Cloudflare build well under its time limit.
      config: { avif: { effort: 2 } },
    },
  },
  build: {
    inlineStylesheets: 'always' // the CSS is small; inlining saves a round trip,
  },
});
