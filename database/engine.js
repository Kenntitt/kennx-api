/*─────────────────────────────────────────
  database/engine.js – ayanaMD by KennDev
  Generic file-backed in-memory store.
  Setiap sub-DB punya file sendiri.
─────────────────────────────────────────*/

import fs   from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Buat instance DB yang terhubung ke satu file JSON.
 * @param {string} filename  - Nama file (e.g. 'users.json')
 * @param {*}      defaults  - Default value kalau file kosong/tidak ada
 * @param {number} interval  - Auto-save interval dalam ms (default 30 detik)
 */
export function createDB(filename, defaults = {}, interval = 30_000) {
  const filePath = path.join(__dirname, filename);

  const db = {
    data: defaults,
    filePath,

    /** Load data dari file */
    load() {
      try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        this.data = JSON.parse(raw);
        // Merge dengan defaults supaya key baru selalu ada
        if (typeof defaults === 'object' && !Array.isArray(defaults)) {
          this.data = { ...defaults, ...this.data };
        }
      } catch {
        this.data = typeof defaults === 'object' ? { ...defaults } : defaults;
      }
      return this;
    },

    /** Simpan data ke file (sync) */
    save() {
      try {
        fs.writeFileSync(filePath, JSON.stringify(this.data, null, 2));
      } catch (e) {
        console.error(`[DB] Save error (${filename}):`, e.message);
      }
      return this;
    },

    /** Simpan data ke file (async, non-blocking) */
    saveAsync() {
      fs.writeFile(filePath, JSON.stringify(this.data, null, 2), (e) => {
        if (e) console.error(`[DB] Async save error (${filename}):`, e.message);
      });
    },
  };

  // Load sekali saat modul di-import
  db.load();

  // Auto-save
  if (interval > 0) {
    setInterval(() => db.saveAsync(), interval);
  }

  return db;
}
