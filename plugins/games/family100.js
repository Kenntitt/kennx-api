// plugins/games/family100.js
// ayanaMD by KennDev — Game Family 100
//
// CARA PAKAI:
//   .family100 / .f100  → mulai game
//   .stopf100           → hentikan game
//   .clue100            → buka huruf pertama semua jawaban yang belum terjawab
//   Jawab langsung tanpa prefix untuk menjawab soal

import axios from 'axios';

// ── State game per grup ───────────────────────────────────────────────────────
const games = {};

const TIMEOUT = 120_000; // 2 menit
const REWARD  = { exp: 20, money: 1000 };

// ── Helpers ───────────────────────────────────────────────────────────────────
function normalize(str) {
  return str.toLowerCase().trim();
}

function buildBoard(jawaban, terjawab, clueOn = false) {
  return jawaban.map((j, i) => {
    const no = `${i + 1}`.padStart(2, '0');
    if (terjawab.has(i)) return `┃ ${no}. ✅ *${j}*`;
    if (clueOn) {
      const huruf = j[0].toUpperCase();
      const sisa  = '＿'.repeat(j.length - 1);
      return `┃ ${no}. 💡 _${huruf}${sisa}_`;
    }
    return `┃ ${no}. ❓ _???_`;
  }).join('\n');
}

async function fetchSoal() {
  const { data } = await axios.get('https://api.siputzx.my.id/api/games/family100', {
    timeout       : 10_000,
    validateStatus: () => true,
    headers       : { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!data?.status || !data?.data) throw new Error('Gagal ambil soal dari API');
  return {
    pertanyaan: data.data.soal,
    jawaban   : data.data.jawaban,
  };
}

function giveReward(senderJid) {
  // Normalisasi JID dulu (hindari LID)
  const user = global.db.data.users[senderJid];
  if (!user) return;
  user.exp   = (user.exp   || 0) + REWARD.exp;
  user.money = (user.money || 0) + REWARD.money;
}

// ── Handler command ───────────────────────────────────────────────────────────
const handler = async (m, { conn, command }) => {
  if (!m.isGroup) return m.reply('⚠️ _Game Family 100 hanya bisa dimainkan di grup._');

  // ── .clue100 ──────────────────────────────────────────────────────────────
  if (/^clue100$/i.test(command)) {
    const g = games[m.chat];
    if (!g)      return m.reply('⚠️ _Tidak ada game yang sedang berjalan._');
    if (g.clueOn) return m.reply('⚠️ _Clue sudah aktif!_');

    g.clueOn = true;
    return conn.sendMessage(m.chat, {
      text:
        `╭━━━〔 *💡 CLUE FAMILY 100* 〕━━━⬣\n` +
        `┃\n` +
        `┃ 📋 *${g.pertanyaan}*\n` +
        `┃\n` +
        buildBoard(g.jawaban, g.terjawab, true) + '\n' +
        `┃\n` +
        `┃ Terjawab: *${g.terjawab.size}/${g.jawaban.length}*\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣`,
    }, { quoted: m });
  }

  // ── .stopf100 ─────────────────────────────────────────────────────────────
  if (/^stopf100$/i.test(command)) {
    const g = games[m.chat];
    if (!g) return m.reply('⚠️ _Tidak ada game yang sedang berjalan._');

    clearTimeout(g.timer);
    delete games[m.chat];
    return m.reply('🛑 _Game Family 100 dihentikan._');
  }

  // ── .family100 / .f100 → mulai game ──────────────────────────────────────
  if (/^(family100|f100)$/i.test(command)) {
    if (games[m.chat]) {
      const g = games[m.chat];
      return conn.sendMessage(m.chat, {
        text:
          `⚠️ _Game sedang berlangsung!_\n\n` +
          `╭━━━〔 *🎮 FAMILY 100* 〕━━━⬣\n` +
          `┃\n` +
          `┃ 📋 *${g.pertanyaan}*\n` +
          `┃\n` +
          buildBoard(g.jawaban, g.terjawab, g.clueOn) + '\n' +
          `┃\n` +
          `┃ Terjawab: *${g.terjawab.size}/${g.jawaban.length}*\n` +
          `╰━━━━━━━━━━━━━━━━━━⬣`,
      }, { quoted: m });
    }

    await m.react('⏳');

    try {
      const soal = await fetchSoal();

      // Timer timeout otomatis
      const timer = setTimeout(async () => {
        const g = games[m.chat];
        if (!g) return;
        const sisa = g.jawaban.filter((_, i) => !g.terjawab.has(i));
        try {
          await conn.sendMessage(m.chat, {
            text:
              `⏰ *Waktu habis!*\n\n` +
              `📋 *${g.pertanyaan}*\n\n` +
              `Jawaban yang belum terjawab:\n` +
              sisa.map(j => `• ${j}`).join('\n') +
              `\n\n_Game berakhir._`,
          });
        } catch {}
        delete games[m.chat];
      }, TIMEOUT);

      games[m.chat] = {
        pertanyaan: soal.pertanyaan,
        jawaban   : soal.jawaban,
        terjawab  : new Set(),
        clueOn    : false,
        starter   : m.sender,
        timer,
      };

      await m.react('✅');

      const adaSpasi = soal.jawaban.some(j => j.includes(' '));

      return conn.sendMessage(m.chat, {
        text:
          `╭━━━〔 *🎮 FAMILY 100* 〕━━━⬣\n` +
          `┃\n` +
          `┃ 📋 *${soal.pertanyaan}*\n` +
          `┃\n` +
          soal.jawaban.map((_, i) => `┃ ${`${i + 1}`.padStart(2, '0')}. ❓ _???_`).join('\n') + '\n' +
          `┃\n` +
          `┃ 💬 _Ketik jawabanmu langsung!_\n` +
          `┃ ⏰ _Waktu: 2 menit_\n` +
          `┃ 💡 _Clue: .clue100_\n` +
          `┃ 🛑 _Stop: .stopf100_\n` +
          (adaSpasi ? `┃ ℹ️ _Beberapa jawaban mengandung spasi_\n` : '') +
          `╰━━━━━━━━━━━━━━━━━━⬣\n> ${global.wm}`,
      }, { quoted: m });

    } catch (e) {
      console.error('[family100] Error:', e.message);
      await m.react('❌');
      return m.reply(`❌ _Gagal mengambil soal. Coba lagi._\n_Detail: ${e.message}_`);
    }
  }
};

// ── handler.all — tangkap jawaban non-command ─────────────────────────────────
handler.all = async function (m) {
  if (!m.isGroup) return;
  if (m.isBaileys || m.fromMe) return;
  if (!m.text?.trim()) return;

  const g = games[m.chat];
  if (!g) return;

  const input = normalize(m.text.trim());

  let matchedIdx     = -1;
  let matchedJawaban = '';

  for (let i = 0; i < g.jawaban.length; i++) {
    if (g.terjawab.has(i)) continue;
    if (normalize(g.jawaban[i]) === input) {
      matchedIdx     = i;
      matchedJawaban = g.jawaban[i];
      break;
    }
  }

  if (matchedIdx === -1) return; // bukan jawaban yang cocok

  g.terjawab.add(matchedIdx);

  // Normalisasi JID sender (hindari LID)
  const senderJid = this.getJid ? this.getJid(m.sender) : this.decodeJid(m.sender);
  const senderNormal = senderJid.endsWith('@lid') ? m.sender : senderJid;
  const senderNum    = senderNormal.split('@')[0];

  giveReward(senderNormal);

  const board  = buildBoard(g.jawaban, g.terjawab, g.clueOn);
  const done   = g.terjawab.size;
  const total  = g.jawaban.length;
  const semua  = done === total;

  if (semua) {
    clearTimeout(g.timer);
    const { pertanyaan } = g;
    delete games[m.chat];

    return this.sendMessage(m.chat, {
      text:
        `╭━━━〔 *🏆 FAMILY 100 SELESAI!* 〕━━━⬣\n` +
        `┃\n` +
        `┃ 📋 *${pertanyaan}*\n` +
        `┃\n` +
        board + '\n' +
        `┃\n` +
        `┃ 🎉 @${senderNum} menjawab terakhir!\n` +
        `┃ ✅ Semua jawaban terjawab!\n` +
        `┃ 💰 +${REWARD.money.toLocaleString('id-ID')} Koin | ⭐ +${REWARD.exp} EXP\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣\n> ${global.wm}`,
      mentions: [senderNormal],
    }, { quoted: m });
  }

  return this.sendMessage(m.chat, {
    text:
      `╭━━━〔 *✅ BETUL!* 〕━━━⬣\n` +
      `┃\n` +
      `┃ 👤 @${senderNum}\n` +
      `┃ 💬 *${matchedJawaban}* → ✅\n` +
      `┃ 💰 +${REWARD.money.toLocaleString('id-ID')} Koin | ⭐ +${REWARD.exp} EXP\n` +
      `┃\n` +
      `┃ 📋 *${g.pertanyaan}*\n` +
      `┃\n` +
      board + '\n' +
      `┃\n` +
      `┃ Terjawab: *${done}/${total}*\n` +
      `╰━━━━━━━━━━━━━━━━━━⬣`,
    mentions: [senderNormal],
  }, { quoted: m });
};

handler.help    = ['family100', 'f100', 'stopf100', 'clue100'];
handler.tags    = ['games'];
handler.command = /^(family100|f100|stopf100|clue100)$/i;
handler.group   = true;

export default handler;