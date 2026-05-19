// plugins/group/cekidgc.js
// ayanaMD by KennDev — Cek ID Grup dari Link

const handler = async (m, { conn, text }) => {
  // Tanpa argumen → tampilkan ID grup saat ini
  if (!text?.trim()) {
    if (!m.isGroup) return m.reply('⚠️ _Perintah ini hanya bisa digunakan di dalam grup._');

    let groupName = m.chat;
    try { groupName = (await conn.groupMetadata(m.chat)).subject || m.chat; } catch {}

    return m.reply(
      `╭━━━〔 *🆔 INFO GRUP* 〕━━━⬣\n` +
      `┃\n` +
      `┃ 📌 *Nama* : ${groupName}\n` +
      `┃ 🆔 *ID*   : ${m.chat}\n` +
      `┃\n` +
      `╰━━━━━━━━━━━━━━━━━━⬣`
    );
  }

  // Ada argumen → cek info grup dari invite link
  const match = text.match(/chat\.whatsapp\.com\/([\w\d]+)/);
  if (!match?.[1]) {
    return m.reply(
      `_❌ Link grup tidak valid._\n\n` +
      `Pastikan formatnya:\nhttps://chat.whatsapp.com/xxxxxxxxxxxxxxxx`
    );
  }

  await m.react('⏳');

  try {
    const info = await (conn.groupGetInviteInfo || conn.groupInviteInfo).call(conn, match[1]);

    await m.react('✅');
    return m.reply(
      `╭━━━〔 *🆔 INFO GRUP* 〕━━━⬣\n` +
      `┃\n` +
      `┃ 📌 *Nama*   : ${info.subject || '-'}\n` +
      `┃ 🆔 *ID*     : ${info.id || '-'}\n` +
      `┃ 👥 *Member* : ${info.size || '-'} orang\n` +
      `┃\n` +
      `╰━━━━━━━━━━━━━━━━━━⬣`
    );
  } catch (err) {
    console.error('[cekidgc] Error:', err.message);
    await m.react('❌');
    return m.reply(`_❌ Gagal mengambil info grup._\n\n_Detail: ${err.message}_`);
  }
};

handler.help    = ['cekidgc [link]'];
handler.tags    = ['tools'];
handler.command = /^cekidgc$/i;
handler.limit   = 1;

export default handler;