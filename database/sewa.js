/*─────────────────────────────────────────
  database/sewa.js – ayanaMD by KennDev
  Menyimpan data sewa/rental per-grup.
  { [groupJid]: { addedBy, addedAt, expiredAt, package } }
─────────────────────────────────────────*/

import { createDB } from './engine.js';

// { [groupJid]: { addedBy, addedAt, expiredAt, package } }
export const sewaDB = createDB('sewa.json', {});

export default sewaDB;
