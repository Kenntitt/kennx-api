/*──────────────────────────────────────────
  lib/rental.js – Sewa Bot Helper
  ayanaMD by KennDev

  FIX: Tidak lagi pakai global.db.data.sewa.
  Sekarang langsung import sewaDB dari
  database/sewa.js supaya DB terpisah.
──────────────────────────────────────────*/

import { sewaDB } from '../database/sewa.js';

// ── Paket ─────────────────────────────────────────────────────────────────────
export const PACKAGES = {
  trial: { days: 3,     label: 'Trial 3 Hari'  },
  basic: { days: 30,    label: 'Basic 30 Hari'  },
  pro  : { days: 90,    label: 'Pro 90 Hari'    },
  vip  : { days: 180,   label: 'VIP 180 Hari'   },
  perm : { days: 36500, label: 'Permanent ♾️'   },
};

// ── Shortcut ke data sewa ──────────────────────────────────────────────────────
function sewa() {
  return sewaDB.data;
}

// ── Format helpers ────────────────────────────────────────────────────────────
export function fmtDate(ms) {
  if (ms >= Date.now() + 36400 * 24 * 60 * 60 * 1000) return '♾️ Permanent';
  return new Date(ms).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
}

export function fmtSisa(ms) {
  const diff = ms - Date.now();
  if (diff <= 0) return '❌ Expired';
  if (diff >= 36400 * 24 * 60 * 60 * 1000) return '♾️ Permanent';
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${d} hari ${h} jam ${m} menit`;
}

// ── CRUD ──────────────────────────────────────────────────────────────────────

export function addRental(jid, sender, days, pkg = 'basic') {
  const db  = sewa();
  const now = Date.now();
  const base = db[jid]?.expiredAt > now ? db[jid].expiredAt : now;
  db[jid] = {
    addedBy  : sender,
    addedAt  : now,
    expiredAt: base + days * 86400000,
    package  : pkg,
  };
  sewaDB.save();
  return db[jid];
}

export function removeRental(jid) {
  const db = sewa();
  if (!db[jid]) return false;
  delete db[jid];
  sewaDB.save();
  return true;
}

export function getRentalInfo(jid) {
  return sewa()[jid] || null;
}

export function isRented(jid) {
  const info = getRentalInfo(jid);
  return info ? info.expiredAt > Date.now() : false;
}

export function getAllRentals() {
  return sewa();
}

export function getRemainingTime(jid) {
  const info = getRentalInfo(jid);
  if (!info) return '❌ Tidak ada sewa';
  return fmtSisa(info.expiredAt);
}

export async function resolveGroupJid(conn, input) {
  if (!input) return null;
  if (input.endsWith('@g.us')) return input;
  const match = input.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
  if (!match) return null;
  try {
    const info = await conn.groupInviteInfo(match[1]);
    return info?.id || null;
  } catch { return null; }
}

export async function getGroupName(conn, jid) {
  try {
    const meta = global.store?.groupMetadata?.[jid]
      || await conn.groupMetadata(jid);
    return meta?.subject || jid.replace('@g.us', '');
  } catch {
    return jid.replace('@g.us', '');
  }
}
