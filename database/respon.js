/*─────────────────────────────────────────
  database/respon.js – ayanaMD by KennDev
  Menyimpan statistik penggunaan command.
─────────────────────────────────────────*/

import { createDB } from './engine.js';

// { [command]: { total, success, last, lastSuccess } }
export const responDB = createDB('respon.json', {});

export default responDB;
