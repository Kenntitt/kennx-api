/*─────────────────────────────────────────
  lib/totalchat.js – ayanaMD by KennDev
  Re-export dari database/totalchat.js
  (DB dipindah ke /database supaya terpusat)
─────────────────────────────────────────*/

export { addChat, getGroupChat, resetGroupChat, default } from '../database/totalchat.js';
