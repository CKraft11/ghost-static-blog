// Thin client for the Ghost Content API. Everything is fetched once per build and cached.
//
// Conventions used in Ghost admin:
//   - Pages tagged `#experience` become the Work Experience cards on the home page
//     (title = job, feature image = logo, excerpt = description, image caption = dates,
//     publish date = sort order).
//   - The page with slug `home` is the hero on the home page.

const GHOST_URL = (import.meta.env.GHOST_URL || process.env.GHOST_URL || '').replace(/\/$/, '');
const GHOST_KEY = import.meta.env.GHOST_CONTENT_KEY || process.env.GHOST_CONTENT_KEY || '';

if (!GHOST_URL || !GHOST_KEY) {
  throw new Error('Set GHOST_URL and GHOST_CONTENT_KEY (see .env.example).');
}

export const ghostOrigin = GHOST_URL;

export interface Tag {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  visibility: 'public' | 'internal';
  count?: { posts: number };
}

export interface Author {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  profile_image: string | null;
  website: string | null;
}

export interface Post {
  id: string;
  uuid: string;
  title: string;
  slug: string;
  html: string | null;
  excerpt: string | null;
  custom_excerpt: string | null;
  feature_image: string | null;
  feature_image_alt: string | null;
  feature_image_caption: string | null;
  featured: boolean;
  published_at: string;
  updated_at: string;
  reading_time: number;
  tags: Tag[];
  authors: Author[];
  primary_tag: Tag | null;
  primary_author: Author | null;
  meta_title: string | null;
  meta_description: string | null;
  og_image: string | null;
  og_title: string | null;
  og_description: string | null;
  custom_template: string | null;
  codeinjection_head: string | null;
  codeinjection_foot: string | null;
}

export interface NavItem {
  label: string;
  url: string;
}

export interface Settings {
  title: string;
  description: string;
  logo: string | null;
  icon: string | null;
  accent_color: string | null;
  cover_image: string | null;
  navigation: NavItem[];
  secondary_navigation: NavItem[];
  meta_title: string | null;
  meta_description: string | null;
  og_image: string | null;
  codeinjection_head: string | null;
  codeinjection_foot: string | null;
  timezone: string;
  locale: string;
}

async function api<T>(resource: string, params: Record<string, string> = {}): Promise<T> {
  const qs = new URLSearchParams({ key: GHOST_KEY, ...params });
  const url = `${GHOST_URL}/ghost/api/content/${resource}/?${qs}`;
  const res = await fetch(url, {
    headers: { 'Accept-Version': 'v5.0', 'X-Forwarded-Proto': 'https' },
  });
  if (!res.ok) {
    throw new Error(`Ghost API ${resource} failed: ${res.status} ${await res.text()}`);
  }
  return res.json() as Promise<T>;
}

const cache = new Map<string, Promise<unknown>>();
function once<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key) as Promise<T>;
}

const EXPERIENCE_TAG = 'hash-experience';
const isExperience = (p: Post) => p.tags.some((t) => t.slug === EXPERIENCE_TAG);

export const getSettings = () =>
  once('settings', async () => (await api<{ settings: Settings }>('settings')).settings);

export const getPosts = () =>
  once('posts', async () => {
    const { posts } = await api<{ posts: Post[] }>('posts', {
      limit: 'all',
      include: 'tags,authors',
      formats: 'html',
      order: 'published_at desc',
    });
    return posts;
  });

const getAllPages = () =>
  once('pages', async () => {
    const { pages } = await api<{ pages: Post[] }>('pages', {
      limit: 'all',
      include: 'tags,authors',
      formats: 'html',
    });
    return pages;
  });

/** Regular pages that get their own URL (About, Resume, ...). */
export const getPages = async () =>
  (await getAllPages()).filter((p) => p.slug !== 'home' && !isExperience(p));

export const getHomePage = async () => (await getAllPages()).find((p) => p.slug === 'home') ?? null;

export const getExperience = async () =>
  (await getAllPages())
    .filter(isExperience)
    .sort((a, b) => a.published_at.localeCompare(b.published_at));

export const getTags = () =>
  once('tags', async () => {
    const { tags } = await api<{ tags: Tag[] }>('tags', {
      limit: 'all',
      include: 'count.posts',
      filter: 'visibility:public',
    });
    return tags.filter((t) => (t.count?.posts ?? 0) > 0);
  });

export const getAuthors = () =>
  once('authors', async () => {
    const { authors } = await api<{ authors: Author[] }>('authors', { limit: 'all' });
    return authors;
  });

export const publicTags = (p: Post) => p.tags.filter((t) => t.visibility === 'public');

export const excerptOf = (p: Post) => p.custom_excerpt || p.excerpt || '';
