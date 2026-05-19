// plugins/group/resetchat.js
// KennBot - Reset Chat Stats
// Developed by KennDev

function formatNumber(n) {
  return Number(n).toLocaleString('id-ID');
}

const handler = async (m, { conn, isAdmin, isOwner }) => {
  if (!isAdmin && !isOwner) {
    return m.reply('⚠️ _Hanya Admin grup yang bisa reset data chat._');
  }

  let meta;
  try {
    meta = await conn.groupMetadata(m.chat);
  } catch {
    return m.reply('❌ _Gagal mengambil info grup._');
  }

  const users = global.db.data.users;

  // Kumpulkan semua JID member dalam berbagai format.
  // Masalah utama: participant Baileys v7 pakai format @lid,
  // tapi db.users bisa menyimpan key @s.whatsapp.net atau @lid
  // tergantung kapan user pertama kali kirim pesan.
  // Solusi: match via JID langsung DAN via nomor telepon (fallback).
  const memberPhones = new Set();
  for (const p of meta.participants) {
    const rawJid  = conn.decodeJid(p.id);
    const normJid = conn.getJid ? conn.getJid(p.id) : rawJid;
    memberPhones.add(rawJid);   // as-is (bisa @lid)
    memberPhones.add(normJid);  // hasil resolusi (bisa @s.whatsapp.net)
    // Nomor saja sebagai fallback terakhir
    const phone = (p.phoneNumber || p.id || '').split('@')[0].replace(/[^0-9]/g, '');
    if (phone) memberPhones.add(phone);
  }

  let totalReset = 0;

  for (const [jid, data] of Object.entries(users)) {
    const phone = jid.split('@')[0].replace(/[^0-9]/g, '');
    const isMember = memberPhones.has(jid) || (phone && memberPhones.has(phone));
    if (isMember && typeof data.chat === 'number') {
      totalReset += data.chat;
      data.chat   = 0;
    }
  }

  await conn.sendMessage(
    m.chat,
    {
      text:
        `🗑️ *Data chat berhasil direset!*\n` +
        `_Total ${formatNumber(totalReset)} pesan dihapus dari statistik._`,
      contextInfo: {
        externalAdReply: {
          title: '🗑️ Reset Chat',
          body: global.wm,
          thumbnailUrl: global.thumb,
          mediaType: 1,
        },
      },
    },
    { quoted: m }
  );
};

handler.help    = ['resetchat'];
handler.tags    = ['group'];
handler.command = /^resetchat$/i;
handler.group   = true;
handler.admin   = true;

export default handler;
