/*─────────────────────────────────────────
  database/users.js – ayanaMD by KennDev
  Menyimpan data per-user:
  exp, limit, premium, banned, dll.
─────────────────────────────────────────*/

import { createDB } from './engine.js';

// { [jid]: { exp, limit, premium, ... } }
export const usersDB = createDB('users.json', {});

export default usersDB;
