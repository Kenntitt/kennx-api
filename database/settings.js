/*─────────────────────────────────────────
  database/settings.js – ayanaMD by KennDev
  Menyimpan setting global bot:
  blockcmd, dll.
─────────────────────────────────────────*/

import { createDB } from './engine.js';

// { blockcmd: [] }
export const settingsDB = createDB('settings.json', { blockcmd: [] });

export default settingsDB;
