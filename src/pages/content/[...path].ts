// Copies files from Ghost (PDFs, videos, GIFs, SVGs) into the build at the same /content/... path,
// so links in posts keep working without the public site touching the Ghost server.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPages, getPosts, getSettings, getHomePage, getExperience } from '../../lib/ghost';
import { mirrorPathsFor } from '../../lib/content';
import { assetFetchUrl } from '../../lib/urls';

export const getStaticPaths = (async () => {
  const [posts, pages, home, experience, settings] = await Promise.all([
    getPosts(),
    getPages(),
    getHomePage(),
    getExperience(),
    getSettings(),
  ]);
  const items = [...posts, ...pages, ...experience, ...(home ? [home] : [])];
  return mirrorPathsFor(items, settings).map((p) => ({
    params: { path: p.replace(/^\/content\//, '') },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const url = assetFetchUrl(`/content/${params.path}`);
  const res = await fetch(url, { headers: { 'X-Forwarded-Proto': 'https' } });
  if (!res.ok) throw new Error(`Could not copy ${url}: ${res.status}`);
  return new Response(await res.arrayBuffer());
};
