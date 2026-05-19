// plugins/info/claim.js
// KennBot - Claim Daily Limit + Money
// Developed by KennDev

const CLAIM_LIMIT    = 10;
const CLAIM_MONEY    = 500;
const CLAIM_COOLDOWN = 24 * 60 * 60 * 1000; // 24 jam

const handler = async (m, { conn }) => {
  const senderJid = conn.decodeJid(m.sender);
  const user      = global.db.data.users[senderJid];

  if (!user) return m.reply('⚠️ _Data kamu tidak ditemukan._');

  const lastclaim = user.lastclaim || 0;
  const now       = Date.now();
  const remaining = CLAIM_COOLDOWN - (now - lastclaim);

  if (remaining > 0) {
    const hours   = Math.floor(remaining / 3_600_000);
    const minutes = Math.floor((remaining % 3_600_000) / 60_000);
    return m.reply(
      `⏳ _Kamu sudah claim hari ini!_\n\n_Coba lagi dalam *${hours}j ${minutes}m*._`
    );
  }

  const oldLimit = user.limit || 0;
  const oldMoney = user.money || 0;

  user.limit     = oldLimit + CLAIM_LIMIT;
  user.money     = oldMoney + CLAIM_MONEY;
  user.lastclaim = now;

  await conn.sendMessage(
    m.chat,
    {
      text:
        `╭━━━〔 *🎁 CLAIM HARIAN* 〕━━━⬣\n` +
        `┃\n` +
        `┃ ✅ Berhasil claim reward harian!\n` +
        `┃\n` +
        `┃ 💎 *+${CLAIM_LIMIT} Limit*\n` +
        `┃ 💰 *+${CLAIM_MONEY} Money*\n` +
        `┃\n` +
        `┃ 📊 *Saldo Kamu Sekarang:*\n` +
        `┃ 💎 Limit : *${user.limit}*\n` +
        `┃ 💰 Money : *$${user.money.toLocaleString('id-ID')}*\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣`,
      contextInfo: {
        externalAdReply: {
          title: '🎁 Claim Harian',
          body: global.wm,
          thumbnailUrl: global.thumb,
          mediaType: 1,
        },
      },
    },
    { quoted: m }
  );
};

handler.help    = ['claim'];
handler.tags    = ['group'];
handler.command = /^claim$/i;

export default handler;