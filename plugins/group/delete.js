// plugins/group/del.js
// ayanaMD by KennDev — Hapus pesan

const handler = async (m, { conn, isOwner, isAdmin, isBotAdmin }) => {
  if (!m.quoted) {
    return m.reply('_⚠️ Reply pesan yang ingin dihapus dengan *.del*_');
  }

  if (m.isGroup && !isAdmin && !isOwner) {
    return m.reply('⚠️ _Hanya Admin grup yang bisa menghapus pesan._');
  }

  try {
    await conn.sendMessage(m.chat, {
      delete: {
        remoteJid  : m.chat,
        id         : m.quoted.id,
        fromMe     : m.quoted.fromMe,
        participant: m.quoted.sender,
      },
    });
    await m.react('🗑️');
  } catch {
    await m.reply('❌ _Gagal menghapus pesan._\n\n_Bot harus jadi admin untuk hapus pesan member._');
  }
};

handler.help    = ['del'];
handler.tags    = ['group'];
handler.command = /^(del|delete)$/i;

export default handler;
