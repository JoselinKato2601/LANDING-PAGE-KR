import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export async function openLocalDatabase(file = ':memory:') {
  const database = new DatabaseSync(file);
  database.exec(await readFile(new URL('../migrations/0001_invitaciones.sql', import.meta.url), 'utf8'));
  const wrap = (statement, values = []) => ({
    bind: (...next) => wrap(statement, next),
    first: async () => statement.get(...values) ?? null,
    all: async () => ({ results: statement.all(...values) })
  });
  return { prepare: sql => wrap(database.prepare(sql)), close: () => database.close() };
}

export function localRateLimit(limit) {
  let minute;
  let counts = new Map();
  return { async limit({ key }) {
    const current = Math.floor(Date.now() / 60_000);
    if (minute !== current) { minute = current; counts = new Map(); }
    const count = (counts.get(key) || 0) + 1;
    counts.set(key, count);
    return { success: count <= limit };
  } };
}

const assetsRoot = new URL('../dist/', import.meta.url);
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.ttf': 'font/ttf'
};

export const localAssets = { async fetch(request) {
  const path = decodeURIComponent(new URL(request.url).pathname).slice(1);
  if (!/^(?:[a-z\d_-]+\/)*[a-z\d_.-]+$/i.test(path) || path === '.' || path === '..') return new Response('No encontrado', { status: 404 });
  try {
    const data = await readFile(new URL(path, assetsRoot));
    return new Response(data, { headers: { 'content-type': mime[extname(path)] || 'application/octet-stream' } });
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'EISDIR') throw error;
    return new Response('No encontrado', { status: 404 });
  }
} };
