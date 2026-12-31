// Numbers shown around the site. All of them are computed from Ghost content at build time.
import { execSync } from 'node:child_process';
import { parse } from 'node-html-parser';
import { SPARE_COLORS, TOPIC_COLORS } from '../site.config';
import { getExperience, getPosts, getTags, publicTags, type Post, type Tag } from './ghost';

export interface Entry {
  post: Post;
  /** Project number: 1 is the oldest post. */
  no: string;
  href: string;
  tags: Tag[];
  words: number;
  figures: number;
  /** Pastel of its most specific topic: the least used one that at least two projects share. */
  color: string;
}

export interface Heading { id: string; text: string; depth: 2 | 3 }

const cache = new Map<string, Entry>();

function measure(post: Post, no: string, uses: Map<string, number>): Entry {
  const root = parse(post.html ?? '');
  const figures = root.querySelectorAll('img').filter((i) => !i.closest('.kg-bookmark-card')).length;
  root.querySelectorAll('script, style, pre, .kg-bookmark-card, .kg-file-card').forEach((n) => n.remove());
  const words = root.structuredText.split(/\s+/).filter(Boolean).length;
  const tags = publicTags(post);
  const count = (t: Tag) => uses.get(t.slug)!;
  const [topic] = [...tags].sort((a, b) => Number(count(a) < 2) - Number(count(b) < 2) || count(a) - count(b));
  return { post, no, href: `/${post.slug}/`, tags, words, figures, color: topic ? topicColor(topic.slug) : SPARE_COLORS.at(-1)! };
}

/** Every post, newest first, numbered in publishing order. */
export async function getEntries(): Promise<Entry[]> {
  const posts = await getPosts();
  const uses = new Map<string, number>();
  posts.flatMap(publicTags).forEach((t) => uses.set(t.slug, (uses.get(t.slug) ?? 0) + 1));
  return posts.map((post, i) => {
    if (!cache.has(post.id)) cache.set(post.id, measure(post, String(posts.length - i), uses));
    return cache.get(post.id)!;
  });
}

/** Topics, most used first. */
export async function getTopics() {
  const [tags, entries] = await Promise.all([getTags(), getEntries()]);
  return tags
    .map((tag) => {
      const own = entries.filter((e) => e.tags.some((t) => t.slug === tag.slug));
      return { tag, count: own.length, words: sum(own, (e) => e.words) };
    })
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count || a.tag.name.localeCompare(b.tag.name));
}

const spare = new Map<string, string>();
export function topicColor(slug: string): string {
  if (!TOPIC_COLORS[slug] && !spare.has(slug)) spare.set(slug, SPARE_COLORS[spare.size % SPARE_COLORS.length]);
  return TOPIC_COLORS[slug] ?? spare.get(slug)!;
}

export const sum = <T>(items: T[], of: (item: T) => number) => items.reduce((n, item) => n + of(item), 0);
export const num = (n: number) => n.toLocaleString('en-US');

/** Section headings of rendered HTML, for the contents list. */
export function outline(html: string): Heading[] {
  return parse(html)
    .querySelectorAll('h2[id], h3[id]')
    .map((h) => ({ id: h.id, text: h.structuredText.trim(), depth: h.tagName === 'H2' ? 2 as const : 3 as const }))
    .filter((h) => h.text);
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** Jobs, newest first, with "MAY 2022 — AUG 2022" (the image caption in Ghost) parsed into months. */
export async function getJobs() {
  const now = new Date();
  const jobs = (await getExperience()).reverse().map((job) => {
    const dates = (job.feature_image_caption ?? '').replace(/<[^>]+>/g, '').trim();
    const months = [...dates.toUpperCase().matchAll(/([A-Z]{3})[A-Z]*\s+(\d{4})/g)].map(
      (m) => Number(m[2]) + MONTHS.indexOf(m[1]) / 12,
    );
    const start = months[0];
    // One date means the job is ongoing.
    const end = months[1] !== undefined ? months[1] + 1 / 12 : now.getFullYear() + (now.getMonth() + 1) / 12;
    return { job, company: job.feature_image_alt || job.title, dates, start, end, ongoing: months.length === 1 };
  });
  // Dates only name the month, so a job left in the month the next one began would overlap it.
  // Split that month instead: the first ends mid-month, the next starts late in it.
  for (const next of jobs) {
    const before = jobs.find((j) => j !== next && !j.ongoing && j.start < next.start && Math.abs(j.end - 1 / 12 - next.start) < 0.01);
    if (!before) continue;
    before.end -= 0.5 / 12;
    next.start += 0.7 / 12;
  }
  return jobs;
}

/** An ISO date as a fractional year, for placing things on the timeline. */
export function yearFraction(iso: string): number {
  const d = new Date(iso);
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  return d.getUTCFullYear() + (d.getTime() - start) / (Date.UTC(d.getUTCFullYear() + 1, 0, 1) - start);
}

export const shortDate = (iso: string | Date) =>
  new Date(iso).toLocaleDateString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric' });

function commit(): string {
  if (process.env.CF_PAGES_COMMIT_SHA) return process.env.CF_PAGES_COMMIT_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}
/** PROD on the live site (Cloudflare building main), DEV everywhere else. */
export const build = { env: process.env.CF_PAGES_BRANCH === 'main' ? 'PROD' : 'DEV', commit: commit() };
