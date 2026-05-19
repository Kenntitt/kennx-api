/*─────────────────────────────────────────
  database/list.js – ayanaMD by KennDev
  Storage engine untuk Store List plugin.
  Dipindahkan dari lib/listdb.js ke sini
  supaya semua DB terpusat di /database.

  Struktur data:
  { "<groupJid>": { "<keyword>": { text, media } } }
  File media: ./tmp/listmedia/
─────────────────────────────────────────*/

import fs   from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createDB } from './engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.join(__dirname, '..');
const MEDIA_DIR = path.join(ROOT, 'tmp', 'listmedia');

fs.mkdirSync(MEDIA_DIR, { recursive: true });

const db = createDB('list.json', {}, 60_000);

/* ── CRUD ─────────────────────────────────────────────────── */

export function addItem(groupJid, keyword, { text, media = null }) {
  if (!db.data[groupJid]) db.data[groupJid] = {};
  db.data[groupJid][keyword] = { text, media };
  db.save();
}

export function getItem(groupJid, keyword) {
  return db.data[groupJid]?.[keyword] ?? null;
}

export function getAllKeywords(groupJid) {
  return Object.keys(db.data[groupJid] || {});
}

export function getItems(groupJid) {
  return db.data[groupJid] || {};
}

export function deleteItem(groupJid, keyword) {
  const item = db.data[groupJid]?.[keyword];
  if (!item) return null;
  delete db.data[groupJid][keyword];
  db.save();
  return item;
}

export function renameItem(groupJid, oldKey, newKey) {
  const g = db.data[groupJid];
  if (!g || !g[oldKey] || g[newKey]) return false;
  g[newKey] = g[oldKey];
  delete g[oldKey];
  db.save();
  return true;
}

export function updateItem(groupJid, keyword, { text, media }) {
  const g = db.data[groupJid];
  if (!g || !g[keyword]) return false;
  if (text  !== undefined) g[keyword].text  = text;
  if (media !== undefined) g[keyword].media = media;
  db.save();
  return true;
}

export function clearItems(groupJid) {
  const g = db.data[groupJid] || {};
  const mediaFiles = Object.values(g).map(v => v.media).filter(Boolean);
  delete db.data[groupJid];
  db.save();
  return mediaFiles;
}

export function totalItems(groupJid) {
  return Object.keys(db.data[groupJid] || {}).length;
}

/* ── Media helpers ────────────────────────────────────────── */

export async function saveMedia(buffer, ext = 'jpg') {
  const filename = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
  fs.writeFileSync(path.join(MEDIA_DIR, filename), buffer);
  return filename;
}

export function readMedia(filename) {
  try { return fs.readFileSync(path.join(MEDIA_DIR, filename)); }
  catch { return null; }
}

export async function deleteMedia(filename) {
  if (!filename) return;
  try { fs.unlinkSync(path.join(MEDIA_DIR, filename)); } catch {}
}

export default db;
