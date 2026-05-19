// KennBot - AFK Plugin (ayanaMD by KennDev)
// Pakai global.db.data.users → field: afk (timestamp/-1), afkReason (string)

function formatDuration(ms) {
  const s = Math.floor((Date.now() - ms) / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d} hari ${h % 24} jam`;
  if (h > 0) return `${h} jam ${m % 60} menit`;
  if (m > 0) return `${m} menit`;
  return `${s} detik`;
}

const handler = async (m, { conn, text }) => {
  const senderJid = conn.getJid ? conn.getJid(m.sender) : conn.decodeJid(m.sender);
  const user = global.db.data.users[senderJid];
  if (!user) return m.reply('⚠️ Data kamu tidak ditemukan di database.');

  // Sudah AFK → cabut AFK
  if (user.afk >= 0) {
    const durasi = formatDuration(user.afk);
    user.afk = -1;
    user.afkReason = '';
    return conn.sendMessage(
      m.chat,
      {
        text: `✅ *${m.pushName || 'User'}* sudah tidak AFK\n\n⏱️ *Durasi* : ${durasi}`,
        contextInfo: {
          externalAdReply: {
            title: 'AFK Off',
            body: global.wm,
            thumbnailUrl: global.thumb,
            mediaType: 1,
          },
        },
      },
      { quoted: m }
    );
  }

  // Set AFK
  const alasan = text?.trim() || '';
  user.afk = Date.now();
  user.afkReason = alasan;

  await conn.sendMessage(
    m.chat,
    {
      text: `🌙 *${m.pushName || 'User'}* sedang AFK\n\n📌 *Alasan* : ${alasan || 'Tanpa alasan'}`,
      contextInfo: {
        externalAdReply: {
          title: 'AFK Mode',
          body: global.wm,
          thumbnailUrl: global.thumb,
          mediaType: 1,
        },
      },
    },
    { quoted: m }
  );
};

// ── Jalan di setiap pesan masuk ──
handler.all = async function (m) {
  if (m.isBaileys || m.fromMe) return;
  const conn = this;

  // 1) Kalau ada mention → cek apakah yang di-mention lagi AFK
  const mentions = m.mentionedJid || [];
  for (const jid of mentions) {
    const normJid = conn.getJid ? conn.getJid(jid) : conn.decodeJid(jid);
    const u = global.db.data.users[normJid];
    if (!u || u.afk < 0) continue;
    const name = await conn.getName(normJid).catch(() => normJid.split('@')[0]);
    await conn.sendMessage(
      m.chat,
      {
        text: `🌙 *${name}* sedang AFK\n\n⏱️ *Sudah* : ${formatDuration(u.afk)}\n📌 *Alasan* : ${u.afkReason || 'Tanpa alasan'}`,
        mentions: [normJid],
      },
      { quoted: m }
    );
    break; // cukup notif satu user
  }

  // 2) Auto-cabut AFK kalau pengirim lagi AFK
  const senderJid = conn.getJid ? conn.getJid(m.sender) : conn.decodeJid(m.sender);
  const user = global.db.data.users[senderJid];
  if (!user || user.afk < 0) return;

  // Jangan cabut kalau pesannya perintah .afk itu sendiri
  try {
    const _prefix = global.prefix instanceof RegExp ? global.prefix : new RegExp(global.prefix);
    if (_prefix.test(m.text) && /^afk/i.test(m.text.replace(_prefix, '').trim())) return;
  } catch {}

  const durasi = formatDuration(user.afk);
  user.afk = -1;
  user.afkReason = '';

  await conn.sendMessage(
    m.chat,
    { text: `✅ *${m.pushName || 'User'}* sudah tidak AFK\n\n⏱️ *Durasi* : ${durasi}` },
    { quoted: m }
  );
};

handler.help    = ['afk [alasan]'];
handler.tags    = ['group'];
handler.command = /^afk$/i;

export default handler;