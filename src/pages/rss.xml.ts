import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { excerptOf, getPosts, getSettings } from '../lib/ghost';

export const GET: APIRoute = async (context) => {
  const [posts, settings] = await Promise.all([getPosts(), getSettings()]);
  return rss({
    title: settings.title,
    description: settings.meta_description || settings.description,
    site: context.site!,
    items: posts.map((p) => ({
      title: p.title,
      link: `/${p.slug}/`,
      pubDate: new Date(p.published_at),
      description: excerptOf(p),
      categories: p.tags.filter((t) => t.visibility === 'public').map((t) => t.name),
    })),
  });
};
