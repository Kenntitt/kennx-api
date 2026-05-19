// KennBot - Tebak Gambar Plugin
// Developed by KennDev
//
// CARA PAKAI:
//   .tebakgambar    → mulai game tebak gambar
//   reply ke soal   → jawab tebakan (tanpa prefix)
//   .clue           → minta clue (huruf pertama dibuka)
//   timeout 60 dtk  → game berhenti otomatis

import axios from 'axios';

// { chat: { imageUrl, answer, deskripsi, starter, soalMsgId, timer, clueUsed } }
const games   = {};
const TIMEOUT = 60 * 1000;
const REWARD  = { exp: 25, gold: 40, limit: 1 };

function fmt(n) { return Number(n).toLocaleString('id-ID'); }

function buildClue(answer) {
  return answer
    .split(' ')
    .map(word => {
      if (!word.length) return '';
      const first = word[0];
      const rest  = '_ '.repeat(word.length - 1).trim();
      return rest.length ? `${first} ${rest}` : first;
    })
    .join('   ');
}

function giveReward(sender) {
  try {
    const user = global.db.data.users[sender];
    if (!user) return;
    user.exp   = (user.exp   || 0) + REWARD.exp;
    user.money = (user.money || 0) + REWARD.gold;
    user.limit = (user.limit || 0) + REWARD.limit;
  } catch {}
}

// ── Main handler (.tebakgambar / .clue) ───────────────────────────────────────
const handler = async (m, { conn, command }) => {
  if (!m.isGroup) return m.reply('⚠️ _Game hanya bisa dimainkan di grup._');

  // ── .tebakgambar ────────────────────────────────────────────────────────────
  if (/^(tebakgambar|tebakgbr)$/i.test(command)) {
    if (games[m.chat]) {
      return m.reply('⚠️ _Game sedang berlangsung!_\n_Reply pesan soal dengan jawaban kamu._');
    }

    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

    try {
      const { data } = await axios.get('https://api.siputzx.my.id/api/games/tebakgambar', {
        timeout       : 15000,
        validateStatus: () => true,
        headers       : { 'User-Agent': 'Mozilla/5.0' },
      });

      if (!data?.status || !data?.data) throw new Error('Response API tidak valid');

      const { img, jawaban, deskripsi } = data.data;
      const answer = jawaban.trim().toUpperCase();

      const sent = await conn.sendMessage(m.chat, {
        image  : { url: img },
        caption:
          `╭━━━〔 *🖼️ TEBAK GAMBAR* 〕━━━⬣\n` +
          `┃\n` +
          `┃ 🤔 *Kira-kira gambar apa ini?*\n` +
          `┃ ⏱️ Waktu  : 60 detik\n` +
          `┃ 🔤 Jumlah : ${answer.replace(/ /g, '').length} huruf\n` +
          `┃ 📝 Kata   : ${answer.split(' ').length} kata\n` +
          `┃\n` +
          `┃ _*Reply* pesan ini dengan jawabanmu!_\n` +
          `┃ _Ketik *.clue* untuk bantuan_\n` +
          `┃\n` +
          `╰━━━━━━━━━━━━━━━━━━⬣`,
      }, { quoted: m });

      const soalMsgId = sent?.key?.id || '';

      const timer = setTimeout(async () => {
        const g = games[m.chat];
        if (!g) return;
        try {
          await conn.sendMessage(m.chat, {
            text:
              `⏰ *Waktu habis!*\n\n` +
              `✅ Jawaban: *${g.answer}*\n` +
              `📝 Info: _${g.deskripsi}_\n\n` +
              `_Game berakhir._`,
          });
        } catch {}
        delete games[m.chat];
      }, TIMEOUT);

      games[m.chat] = { imageUrl: img, answer, deskripsi, starter: m.sender, soalMsgId, timer, clueUsed: false };

    } catch (err) {
      console.error('[tebakgambar] Error:', err.message);
      await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
      return m.reply(`❌ _Gagal mengambil soal._\n_Detail: ${err.message}_`);
    }
    return;
  }

  // ── .clue ───────────────────────────────────────────────────────────────────
  if (/^clue$/i.test(command)) {
    const g = games[m.chat];
    if (!g) return m.reply('⚠️ _Tidak ada game yang sedang berlangsung._');

    g.clueUsed = true;
    return conn.sendMessage(m.chat, {
      text:
        `╭━━━〔 *💡 CLUE* 〕━━━⬣\n` +
        `┃\n` +
        `┃ 🔤 *${buildClue(g.answer)}*\n` +
        `┃\n` +
        `┃ _Huruf pertama tiap kata dibuka_\n` +
        `┃ _Reply pesan soal dengan jawabanmu!_\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣`,
    }, { quoted: m });
  }
};

// ── Handler jawaban (reply tanpa prefix) ──────────────────────────────────────
handler.all = async function (m) {
  const g = games[m.chat];
  if (!g) return;
  if (m.isBaileys || m.fromMe) return;

  // Harus reply ke pesan bot
  if (!m.quoted) return;
  const quotedFromMe = m.quoted.fromMe === true;
  const quotedId     = m.quoted.id?.trim().toUpperCase() || '';
  const soalId       = g.soalMsgId?.trim().toUpperCase() || '';
  const isReply      = quotedFromMe || (quotedId && soalId && quotedId === soalId);
  if (!isReply) return;

  const jawaban = m.text?.trim().toUpperCase();
  if (!jawaban) return;

  if (jawaban === g.answer) {
    clearTimeout(g.timer);
    const { answer, deskripsi } = g;
    delete games[m.chat];

    // Normalisasi JID
    const senderJid = this.decodeJid ? this.decodeJid(m.sender) : m.sender;
    giveReward(senderJid);

    return this.sendMessage(m.chat, {
      text:
        `╭━━━〔 *🎉 BENAR!* 〕━━━⬣\n` +
        `┃\n` +
        `┃ 🏆 @${senderJid.split('@')[0]} menjawab benar!\n` +
        `┃ ✅ Jawaban : *${answer}*\n` +
        `┃ 📝 Info    : _${deskripsi}_\n` +
        `┃\n` +
        `┃ 🎁 *Hadiah:*\n` +
        `┃ ✨ +${REWARD.exp} EXP\n` +
        `┃ 💰 +${fmt(REWARD.gold)} Gold\n` +
        `┃ 💎 +${REWARD.limit} Limit\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣`,
      mentions: [senderJid],
    }, { quoted: m });
  }

  return this.sendMessage(m.chat, {
    text: `❌ *${jawaban}* salah! Coba lagi.`,
  }, { quoted: m });
};

handler.help    = ['tebakgambar', 'clue'];
handler.tags    = ['games'];
handler.command = /^(tebakgambar|tebakgbr|clue)$/i;
handler.group   = true;
export default handler;