// plugins/group/closegc.js
// KennBot - Close/Open Group Chat
// Developed by KennDev

const handler = async (m, { conn, isAdmin, isOwner, isBotAdmin }) => {
  if (!(isAdmin || isOwner)) return global.dfail('admin', m, conn);
  if (!isBotAdmin)           return global.dfail('botAdmin', m, conn);

  const isClose = /^closegc$/i.test(m.command);

  try {
    await conn.groupSettingUpdate(m.chat, isClose ? 'announcement' : 'not_announcement');
    await conn.sendMessage(m.chat, {
      text: isClose
        ? '🔒 *Grup berhasil ditutup!*\n_Hanya admin yang bisa kirim pesan._'
        : '🔓 *Grup berhasil dibuka!*\n_Semua member bisa kirim pesan._',
      contextInfo: {
        externalAdReply: {
          title: isClose ? '🔒 Grup Ditutup' : '🔓 Grup Dibuka',
          body: global.wm,
          thumbnailUrl: global.thumb,
          mediaType: 1,
        },
      },
    }, { quoted: m });
  } catch (e) {
    m.reply(`❌ Gagal: ${e.message}`);
  }
};

handler.help     = ['closegc', 'opengc'];
handler.tags     = ['group'];
handler.command  = /^(closegc|opengc)$/i;
handler.group    = true;
handler.admin    = true;
handler.botAdmin = true;

export default handler;