/*─────────────────────────────────────────
  database/totalchat.js – ayanaMD by KennDev
  Storage engine untuk Total Chat plugin.
  Dipindahkan dari lib/totalchat.js ke sini
  supaya semua DB terpusat di /database.

  Struktur data:
  { "<groupJid>": { "<senderJid>": <count> } }
─────────────────────────────────────────*/

import { createDB } from './engine.js';

const db = createDB('totalchat.json', {}, 60_000);

/** Tambah 1 hitungan chat untuk sender di group */
export function addChat(groupJid, senderJid) {
  if (!db.data[groupJid])            db.data[groupJid] = {};
  if (!db.data[groupJid][senderJid]) db.data[groupJid][senderJid] = 0;
  db.data[groupJid][senderJid] += 1;
}

/** Ambil semua data chat satu group */
export function getGroupChat(groupJid) {
  return db.data[groupJid] || {};
}

/** Reset data chat satu group */
export function resetGroupChat(groupJid) {
  db.data[groupJid] = {};
  db.save();
}

export default db;
