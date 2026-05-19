// plugins/group/storelist.js
// ayanaMD by KennDev — Store List (keyword tanpa prefix)
//
// CARA PAKAI:
//   .addlist pay|teks isi          → tambah keyword "pay"
//   .addlist info|Hay @name!       → @name diganti nama user saat dipanggil
//   Kirim/reply gambar + caption   → simpan dengan foto
//   pay                            → ketik keyword TANPA titik → tampil isinya
//   .list                          → lihat semua keyword di grup
//   .dellist pay                   → hapus keyword
//   .renamelist pay|payment        → rename keyword
//   .updatelist pay|teks baru      → update isi
//   .clearlist                     → hapus semua list di grup

import { downloadContentFromMessage } from 'wileys';
import {
  addItem, getItem, getAllKeywords, deleteItem,
  renameItem, updateItem, clearItems, totalItems,
  saveMedia, deleteMedia, readMedia,
} from '../../lib/listdb.js';

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Ganti @name dengan nama pemanggil */
function resolveName(text, name) {
  return text?.replace(/@name/gi, name || 'Kamu') || '';
}

/** Download media dari pesan (image/video/dll) */
async function downloadMedia(msg, mtype) {
  const stream = await downloadContentFromMessage(
    msg.message[mtype],
    mtype.replace('Message', '')
  );
  let buf = Buffer.from([]);
  for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
  return buf;
}

// ── before() — intercept keyword tanpa prefix ─────────────────────────────────
// Dipanggil untuk SETIAP pesan sebelum command loop.
// Kalau pesan cocok keyword list, langsung tampilkan & return true (stop loop).
const before = async function (m, { conn, isOwner, isAdmin }) {
  if (!m.isGroup) return false;
  if (m.isBaileys || m.fromMe) return false;

  // Hanya intercept pesan yang TIDAK diawali prefix (bukan command biasa)
  const hasPrefix = /^[xzXZ/!#$%+^=.\-]/.test(m.text || '');
  if (hasPrefix) return false;

  const keyword = (m.text || '').trim().toLowerCase().split(/\s+/)[0];
  if (!keyword) return false;

  const item = getItem(m.chat, keyword);
  if (!item) return false; // bukan keyword list, lanjut normal

  const callerName = (await conn.getName(m.sender)) || m.name || 'User';
  const text  = resolveName(item.text || '', callerName);
  const media = item.media ? readMedia(item.media) : null;

  if (media) {
    await conn.sendMessage(m.chat, { image: media, caption: text }, { quoted: m });
  } else {
    await m.reply(text);
  }

  return true; // stop — jangan proses sebagai command
};

// ── Main handler — command .addlist / .dellist / dll ─────────────────────────
const handler = async (m, { conn, command, text, usedPrefix, isOwner, isAdmin, isBotAdmin, participants }) => {
  if (!m.isGroup) return m.reply('⚠️ _Perintah ini hanya bisa digunakan di grup._');

  // Tentukan apakah user boleh manage list
  const senderJid = conn.getJid ? conn.getJid(m.sender) : conn.decodeJid(m.sender);
  const isAdminOrOwner = isAdmin || isOwner;
  const callerName = (await conn.getName(m.sender)) || m.name || 'User';

  // ── .addlist keyword|teks ────────────────────────────────────────────────
  if (/^addlist$/i.test(command)) {
    if (!isAdminOrOwner)
      return m.reply('⚠️ _Hanya Admin grup / Owner yang bisa menambahkan list._');

    if (!text?.trim()) {
      return m.reply(
        `╭━━━〔 *📋 FORMAT ADDLIST* 〕━━━⬣\n` +
        `┃\n` +
        `┃ *.addlist keyword|teks*\n` +
        `┃\n` +
        `┃ 💡 Contoh:\n` +
        `┃ .addlist pay|Pembayaran via Dana\n` +
        `┃ .addlist info|Hay @name, cek ini!\n` +
        `┃\n` +
        `┃ 📸 Dengan gambar:\n` +
        `┃ Kirim/reply foto + caption addlist\n` +
        `┃\n` +
        `┃ 💡 @name = nama user yang memanggil\n` +
        `┃\n` +
        `┃ 💡 Tips newline:\n` +
        `┃ Ketik \\n untuk ganti baris\n` +
        `┃ Atau reply pesan rapi + .addlist keyword\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣`
      );
    }

    const [rawKey, ...rest] = text.split('|');
    const keyword = rawKey.trim().toLowerCase();
    // Ambil isi: dari quoted message (preserve newline) atau dari teks setelah |
    let isi = '';
    if (rest.join('|').trim()) {
      // Ada teks setelah | → pakai itu, support \n literal sebagai newline
      isi = rest.join('|').trim().replace(/\\n/g, '\n');
    } else if (m.quoted?.text) {
      // Tidak ada teks setelah | tapi ada quoted → pakai teks quoted
      isi = m.quoted.text.trim();
    }

    if (!keyword) return m.reply('⚠️ _Keyword tidak boleh kosong._');
    if (!isi)     return m.reply('⚠️ _Format: `.addlist keyword|teks` atau reply pesan + `.addlist keyword`_');

    await m.react('⏳');

    // Download gambar jika ada (pesan langsung atau quoted)
    let mediaFilename = null;
    try {
      if (m.mtype === 'imageMessage') {
        const buf = await downloadMedia(m, 'imageMessage');
        mediaFilename = await saveMedia(buf, 'jpg');
      } else if (m.quoted?.mtype === 'imageMessage') {
        const buf = await downloadMedia(m.quoted, 'imageMessage');
        mediaFilename = await saveMedia(buf, 'jpg');
      }
    } catch (e) {
      console.error('[addlist] Gagal simpan gambar:', e.message);
    }

    addItem(m.chat, keyword, { text: isi, media: mediaFilename });
    await m.react('✅');

    return m.reply(
      `✅ *List berhasil ditambahkan!*\n\n` +
      `🔑 *Keyword* : ${keyword}\n` +
      `📝 *Teks*    : ${isi}\n` +
      `🖼️ *Foto*    : ${mediaFilename ? '✅ Ada' : '➖ Tidak ada'}\n\n` +
      `_Ketik *${keyword}* (tanpa titik) untuk memanggil list ini._`
    );
  }

  // ── .dellist keyword ─────────────────────────────────────────────────────
  if (/^dellist$/i.test(command)) {
    if (!isAdminOrOwner)
      return m.reply('⚠️ _Hanya Admin grup / Owner yang bisa menghapus list._');

    const keyword = text?.trim().toLowerCase();
    if (!keyword)
      return m.reply('⚠️ _Format: `.dellist keyword`_');

    const old = deleteItem(m.chat, keyword);
    if (!old)
      return m.reply(`⚠️ _Keyword *${keyword}* tidak ditemukan._`);

    if (old.media) await deleteMedia(old.media);

    return m.reply(
      `🗑️ List *${keyword}* berhasil dihapus.\n_Sisa: ${totalItems(m.chat)} item_`
    );
  }

  // ── .renamelist oldkey|newkey ─────────────────────────────────────────────
  if (/^renamelist$/i.test(command)) {
    if (!isAdminOrOwner)
      return m.reply('⚠️ _Hanya Admin grup / Owner yang bisa rename list._');

    const [oldKey, newKey] = (text || '').split('|').map(s => s.trim().toLowerCase());
    if (!oldKey || !newKey)
      return m.reply('⚠️ _Format: `.renamelist keyword lama|keyword baru`_');

    const ok = renameItem(m.chat, oldKey, newKey);
    return m.reply(
      ok
        ? `✅ Keyword *${oldKey}* berhasil direname ke *${newKey}*.`
        : `⚠️ _Keyword *${oldKey}* tidak ditemukan atau *${newKey}* sudah ada._`
    );
  }

  // ── .updatelist keyword|teks baru ────────────────────────────────────────
  if (/^updatelist$/i.test(command)) {
    if (!isAdminOrOwner)
      return m.reply('⚠️ _Hanya Admin grup / Owner yang bisa update list._');

    const [rawKey, ...rest] = (text || '').split('|');
    const keyword = rawKey?.trim().toLowerCase();
    const newText = rest.join('|').trim();

    if (!keyword || !newText)
      return m.reply('⚠️ _Format: `.updatelist keyword|teks baru`_');

    // Cek gambar baru
    let mediaFilename = null;
    try {
      if (m.mtype === 'imageMessage') {
        const buf = await downloadMedia(m, 'imageMessage');
        mediaFilename = await saveMedia(buf, 'jpg');
      } else if (m.quoted?.mtype === 'imageMessage') {
        const buf = await downloadMedia(m.quoted, 'imageMessage');
        mediaFilename = await saveMedia(buf, 'jpg');
      }
    } catch {}

    // Hapus media lama kalau ada pengganti
    if (mediaFilename) {
      const old = getItem(m.chat, keyword);
      if (old?.media) await deleteMedia(old.media);
    }

    const ok = updateItem(m.chat, keyword, {
      text : newText,
      ...(mediaFilename !== null && { media: mediaFilename }),
    });

    return m.reply(
      ok
        ? `✅ List *${keyword}* berhasil diupdate.`
        : `⚠️ _Keyword *${keyword}* tidak ditemukan._`
    );
  }

  // ── .clearlist ────────────────────────────────────────────────────────────
  if (/^clearlist$/i.test(command)) {
    if (!isAdminOrOwner)
      return m.reply('⚠️ _Hanya Admin grup / Owner yang bisa menghapus semua list._');

    const total = totalItems(m.chat);
    if (!total)
      return m.reply('📋 _List di grup ini sudah kosong._');

    const medias = clearItems(m.chat);
    for (const f of medias) await deleteMedia(f);

    return m.reply(`🗑️ *${total} item* berhasil dihapus dari list grup ini.`);
  }

  // ── .list ─────────────────────────────────────────────────────────────────
  if (/^list$/i.test(command)) {
    const keywords = getAllKeywords(m.chat);

    if (!keywords.length) {
      return m.reply(
        `📋 *List masih kosong.*\n\n` +
        `_Admin bisa tambahkan dengan:_\n` +
        `_.addlist keyword|teks_`
      );
    }

    let groupName = m.chat.split('@')[0];
    try { groupName = (await conn.groupMetadata(m.chat)).subject; } catch {}

    return conn.sendMessage(m.chat, {
      text:
        `╭━━━〔 *🛍️ LIST ${groupName.toUpperCase()}* 〕━━━⬣\n` +
        `┃\n` +
        `┃ 👋 Hay *${callerName}*!\n` +
        `┃ 📦 Ada *${keywords.length} list* buat kamu\n` +
        `┃\n` +
        `┣━━━〔 *📋 KEYWORD* 〕\n` +
        keywords.map((k, i) => `┃ ${i + 1}. ${k}`).join('\n') + '\n' +
        `┃\n` +
        `┃ _Ketik keyword di atas (tanpa titik) untuk melihat isinya_\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣\n> ${global.wm}`,
    }, { quoted: m });
  }
};

handler.before  = before;
handler.help    = ['list', 'addlist <keyword|teks>', 'dellist <keyword>', 'renamelist <lama|baru>', 'updatelist <keyword|teks>', 'clearlist'];
handler.tags    = ['group'];
handler.command = /^(addlist|dellist|renamelist|updatelist|clearlist|list)$/i;
handler.group   = true;

export default handler;
