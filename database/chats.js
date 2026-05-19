/*─────────────────────────────────────────
  database/chats.js – ayanaMD by KennDev
  Menyimpan setting per-chat/group:
  welcome, antilink, mute, sewa, dll.
─────────────────────────────────────────*/

import { createDB } from './engine.js';

// { [jid]: { welcome, mute, antilink, ... } }
export const chatsDB = createDB('chats.json', {});

export default chatsDB;
