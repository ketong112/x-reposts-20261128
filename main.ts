// x-reposts-20261128 — make.fun bounty makefun-x-reposts-02 (Node 22, standard
// library only, no network, no wall clock, no files outside this repository).
//
// The entry is the posts themselves: posts of our own on X, each quoting or
// replying directly to a different one of make.fun's newest posts on
// x.com/makefunai, make.fun or @makefunai and our play code in each one's own
// words. POSTS.json at this repository's root names them; the house reads
// their reposts, quotes and likes from X. Nothing this program writes about
// the posts is scored.
//
// What this program does: it reads POSTS.json, checks every entry is an
// x.com or twitter.com status address, copies the file byte for byte to the
// output directory (where the gate reads it as /output/POSTS.json), and
// prints a deterministic summary (total posts, the list, and the scoring
// rule). It prints nothing else and exits non-zero on a bad list.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const HOSTS = new Set([
  'x.com',
  'www.x.com',
  'mobile.x.com',
  'twitter.com',
  'www.twitter.com',
  'mobile.twitter.com',
]);

function isStatusUrl(text: string): boolean {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  if (!HOSTS.has(url.hostname)) return false;
  // https://x.com/<handle>/status/<digits> or /i/web/status/<digits>
  return /^\/[^/]+\/status\/\d+$/.test(url.pathname) || /^\/i\/web\/status\/\d+$/.test(url.pathname);
}

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'));
const data: unknown = JSON.parse(raw.toString('utf8'));
if (typeof data !== 'object' || data === null || !Array.isArray((data as { posts?: unknown }).posts)) {
  console.error('POSTS.json must be an object of the form {"posts": [...]}');
  process.exit(1);
}
const posts = (data as { posts: unknown[] }).posts;
if (posts.length > 15) {
  console.error(`POSTS.json names ${posts.length} posts; at most 15 are allowed`);
  process.exit(1);
}
for (const post of posts) {
  if (typeof post !== 'string' || !isStatusUrl(post)) {
    console.error(`Not an x.com or twitter.com status address: ${String(post)}`);
    process.exit(1);
  }
}
// The gate requires every post to come from one X account: catch a mixed
// list here instead of letting the entry be refused at grading. A
// /i/web/status/<id> address carries no handle, so it is skipped here.
const handles = new Set<string>();
for (const post of posts as string[]) {
  const m = /^\/([^/]+)\/status\/\d+$/.exec(new URL(post).pathname);
  if (m) handles.add(m[1].toLowerCase());
}
if (handles.size > 1) {
  console.error(`POSTS.json names posts from ${handles.size} X accounts; all posts must come from one account`);
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw);

console.log(`posts: ${posts.length}`);
for (const post of posts as string[]) {
  console.log(`- ${post}`);
}
console.log('score: 2 points per repost, 2 per quote, 1 per like (views and replies count 0)');
