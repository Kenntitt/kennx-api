// KennBot - Rental / Sewa Bot Plugin
// Developed by KennDev
//
// CARA PAKAI:
//   .addsewa <link/id> [hari] [paket]  → sewa grup (tanpa hari = permanent)
//   .stopsewa <link/id>                → hentikan sewa
//   .perpanjang <link/id> <hari>       → perpanjang sewa
//   .listsewa                          → lihat semua sewa aktif
//   .ceksewa                           → cek status sewa grup ini (siapapun)

import {
  PACKAGES,
  addRental, removeRental, getRentalInfo,
  getAllRentals, getRemainingTime, isRented,
  resolveGroupJid, getGroupName, fmtDate, fmtSisa,
} from '../../lib/rental.js';

const handler = async (m, { conn, args, command }) => {

  // ── CEKSEWA (siapapun, harus di grup) ──────────────────────────────────────
  if (/^(ceksewa|cekrental)$/i.test(command)) {
    if (!m.isGroup) return m.reply('⚠️ _Perintah ini hanya bisa dipakai di dalam grup._');

    const info = getRentalInfo(m.chat);
    if (!info) {
      return m.reply(
        `⚠️ *Bot belum aktif di grup ini.*\n\n` +
        `_Hubungi owner untuk mengaktifkan:_\n` +
        `👑 *${global.nameowner}* — ${global.nomorown}`
      );
    }

    const active = info.expiredAt > Date.now();
    return m.reply(
      `╭━━━〔 *🔍 STATUS SEWA* 〕━━━⬣\n` +
      `┃\n` +
      `┃ 🚦 *Status*  : ${active ? '✅ Aktif' : '❌ Expired'}\n` +
      `┃ 📦 *Paket*   : ${PACKAGES[info.package]?.label || info.package || '-'}\n` +
      `┃ ⏰ *Expired* : ${fmtDate(info.expiredAt)}\n` +
      `┃ ⏱️ *Sisa*    : ${getRemainingTime(m.chat)}\n` +
      `┃\n` +
      `╰━━━━━━━━━━━━━━━━━━⬣`
    );
  }

  // ── ADDSEWA ────────────────────────────────────────────────────────────────
  if (/^addsewa$/i.test(command)) {
    const input  = args[0];
    const arg1   = args[1]?.toLowerCase();
    const isPerm = !arg1 || arg1 === 'perm' || arg1 === 'permanent';
    const days   = isPerm ? 36500 : parseInt(args[1]);
    const pkg    = args[2]?.toLowerCase() || (isPerm ? 'perm' : 'basic');

    if (!input || (!isPerm && (isNaN(days) || days <= 0))) {
      return m.reply(
        `╭━━━〔 *📋 FORMAT ADDSEWA* 〕━━━⬣\n` +
        `┃\n` +
        `┃ *.addsewa <link/id> [hari] [paket]*\n` +
        `┃\n` +
        `┃ 💡 Contoh:\n` +
        `┃ .addsewa https://chat.whatsapp.com/xxx\n` +
        `┃  → Permanent (tanpa expired)\n` +
        `┃\n` +
        `┃ .addsewa https://chat.whatsapp.com/xxx 30\n` +
        `┃  → Sewa 30 hari\n` +
        `┃\n` +
        `┃ .addsewa https://chat.whatsapp.com/xxx 30 vip\n` +
        `┃  → Sewa 30 hari paket VIP\n` +
        `┃\n` +
        `┣━━━〔 *📦 PAKET TERSEDIA* 〕\n` +
        Object.entries(PACKAGES).map(([k, v]) => `┃ • ${k.padEnd(6)}: ${v.label}`).join('\n') +
        `\n┃\n╰━━━━━━━━━━━━━━━━━━⬣`
      );
    }

    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

    const groupJid = await resolveGroupJid(conn, input);
    if (!groupJid) {
      await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
      return m.reply(
        `❌ *Gagal resolve link grup!*\n\n` +
        `_Pastikan link valid dan bot sudah ada di dalam grup._\n` +
        `_Atau gunakan Group ID langsung (format: 120363xxx@g.us)_`
      );
    }

    const groupName = await getGroupName(conn, groupJid);
    const info      = addRental(groupJid, m.sender, days, pkg);

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
    await m.reply(
      `╭━━━〔 *🎉 SEWA BERHASIL* 〕━━━⬣\n` +
      `┃\n` +
      `┃ 👥 *Grup*     : ${groupName}\n` +
      `┃ 📦 *Paket*    : ${PACKAGES[pkg]?.label || pkg}\n` +
      `┃ 📅 *Durasi*   : ${isPerm ? 'Permanent ♾️' : days + ' hari'}\n` +
      `┃ ⏰ *Expired*  : ${fmtDate(info.expiredAt)}\n` +
      `┃ 👑 *Oleh*     : ${m.sender.split('@')[0]}\n` +
      `┃\n` +
      `╰━━━━━━━━━━━━━━━━━━⬣`
    );

    // Notif ke grup yang disewa
    try {
      await conn.sendMessage(groupJid, {
        text:
          `🎉 *${global.namebot} telah diaktifkan di grup ini!*\n\n` +
          `📦 *Paket*   : ${PACKAGES[pkg]?.label || pkg}\n` +
          `⏰ *Expired* : ${fmtDate(info.expiredAt)}\n\n` +
          `_Ketik *.menu* untuk melihat semua fitur._\n` +
          `_— ${global.namebot} by ${global.nameowner}_`,
      });
    } catch { /* bot belum di dalam grup */ }

    return;
  }

  // ── STOPSEWA ───────────────────────────────────────────────────────────────
  if (/^stopsewa$/i.test(command)) {
    const input = args[0];
    if (!input) return m.reply('_⚠️ Format: *.stopsewa <link/id>*_\n\n_Contoh: .stopsewa https://chat.whatsapp.com/xxx_');

    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

    const groupJid = await resolveGroupJid(conn, input);
    if (!groupJid) {
      await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
      return m.reply('❌ _Gagal resolve link grup._');
    }

    const removed = removeRental(groupJid);
    await conn.sendMessage(m.chat, { react: { text: removed ? '✅' : '⚠️', key: m.key } });

    if (removed) {
      try {
        await conn.sendMessage(groupJid, {
          text:
            `⏰ *Sewa bot di grup ini telah dihentikan.*\n\n` +
            `_Hubungi owner untuk mengaktifkan kembali._\n` +
            `👑 *${global.nameowner}* — ${global.nomorown}`,
        });
      } catch {}
    }

    return m.reply(
      removed
        ? `✅ *Sewa grup berhasil dihentikan.*`
        : `⚠️ _Grup tersebut tidak memiliki sewa aktif._`
    );
  }

  // ── PERPANJANG ─────────────────────────────────────────────────────────────
  if (/^perpanjang$/i.test(command)) {
    const input = args[0];
    const days  = parseInt(args[1]);

    if (!input || isNaN(days) || days <= 0) {
      return m.reply('_⚠️ Format: *.perpanjang <link/id> <hari>*\n\nContoh: .perpanjang https://chat.whatsapp.com/xxx 30_');
    }

    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

    const groupJid = await resolveGroupJid(conn, input);
    if (!groupJid) {
      await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
      return m.reply('❌ _Gagal resolve link grup._');
    }

    const groupName = await getGroupName(conn, groupJid);
    const oldInfo   = getRentalInfo(groupJid);
    const pkg       = oldInfo?.package || 'basic';
    const info      = addRental(groupJid, m.sender, days, pkg);

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
    await m.reply(
      `╭━━━〔 *🔄 SEWA DIPERPANJANG* 〕━━━⬣\n` +
      `┃\n` +
      `┃ 👥 *Grup*    : ${groupName}\n` +
      `┃ 📦 *Paket*   : ${PACKAGES[pkg]?.label || pkg}\n` +
      `┃ ➕ *Tambah*  : +${days} hari\n` +
      `┃ ⏰ *Expired* : ${fmtDate(info.expiredAt)}\n` +
      `┃ ⏱️ *Sisa*    : ${getRemainingTime(groupJid)}\n` +
      `┃\n` +
      `╰━━━━━━━━━━━━━━━━━━⬣`
    );

    try {
      await conn.sendMessage(groupJid, {
        text:
          `✅ *Sewa bot diperpanjang +${days} hari!*\n\n` +
          `⏰ *Expired baru* : ${fmtDate(info.expiredAt)}\n\n` +
          `_— ${global.namebot} by ${global.nameowner}_`,
      });
    } catch {}

    return;
  }

  // ── LISTSEWA ───────────────────────────────────────────────────────────────
  if (/^listsewa$/i.test(command)) {
    const all  = getAllRentals();
    const keys = Object.keys(all);
    const now  = Date.now();

    if (!keys.length) return m.reply('📋 _Belum ada sewa aktif._');

    const active  = keys.filter(k => all[k].expiredAt > now);
    const expired = keys.filter(k => all[k].expiredAt <= now);

    let text = `╭━━━〔 *📋 DAFTAR SEWA* 〕━━━⬣\n┃\n`;
    text    += `┃ ✅ Aktif: *${active.length}* | ⏰ Expired: *${expired.length}*\n┃\n`;

    if (active.length) {
      text += `┣━━ *AKTIF* ━━\n`;
      for (let i = 0; i < active.length; i++) {
        const jid  = active[i];
        const r    = all[jid];
        const name = await getGroupName(conn, jid);
        text += `┃ ${i + 1}. *${name}*\n`;
        text += `┃    📦 ${PACKAGES[r.package]?.label || r.package || 'basic'}\n`;
        text += `┃    ⏱️ Sisa: ${fmtSisa(r.expiredAt)}\n┃\n`;
      }
    }

    if (expired.length) {
      text += `┣━━ *EXPIRED* ━━\n`;
      for (const jid of expired) {
        const name = await getGroupName(conn, jid);
        text += `┃ ❌ ${name}\n`;
      }
      text += `┃\n`;
    }

    text += `╰━━━━━━━━━━━━━━━━━━⬣`;
    return conn.sendMessage(m.chat, { text }, { quoted: m });
  }
};

handler.help    = ['addsewa', 'stopsewa', 'perpanjang', 'listsewa', 'ceksewa'];
handler.tags    = ['owner'];
handler.command = /^(addsewa|stopsewa|perpanjang|listsewa|ceksewa)$/i;
handler.owner   = true;
export default handler;