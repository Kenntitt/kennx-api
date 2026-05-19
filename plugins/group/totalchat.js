// plugins/group/totalchat.js
// KennBot - Total Chat Ranking (per-group DB)
// Developed by KennDev

import { getGroupChat } from '../../lib/totalchat.js';

const MEDAL = ['🥇', '🥈', '🥉'];

function formatNumber(n) {
  return Number(n).toLocaleString('id-ID');
}

function buildBar(count, max, size = 8) {
  if (!max) return '▱'.repeat(size);
  const filled = Math.round((count / max) * size);
  return '▰'.repeat(filled) + '▱'.repeat(size - filled);
}

const handler = async (m, { conn }) => {
  let meta;
  try {
    meta = await conn.groupMetadata(m.chat);
  } catch {
    return m.reply('❌ _Gagal mengambil info grup._');
  }

  const chatData = getGroupChat(m.chat);

  if (!Object.keys(chatData).length) {
    return m.reply('📊 _Belum ada data chat member di grup ini._');
  }

  const botJid = conn.decodeJid(conn.user.id);

  // Resolve semua JID member supaya bisa filter non-member
  const memberSet = new Set(
    meta.participants
      .map(p => p.phoneNumber
        ? conn.decodeJid(p.phoneNumber)
        : conn.getJid ? conn.getJid(p.id) : conn.decodeJid(p.id)
      )
      .filter(jid => jid && jid !== botJid)
  );

  const ranking = Object.entries(chatData)
    .filter(([jid, count]) => memberSet.has(jid) && count > 0)
    .map(([jid, count]) => ({ jid, count }))
    .sort((a, b) => b.count - a.count);

  if (!ranking.length) {
    return m.reply('📊 _Belum ada data chat member di grup ini._');
  }

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

  const mentions  = ranking.map(r => r.jid);
  const listText  = ranking.map((r, i) => {
    const medal = MEDAL[i] || `${i + 1}.`;
    const bar   = buildBar(r.count, ranking[0].count);
    return `┃ ${medal} @${r.jid.split('@')[0]}\n┃    💬 ${formatNumber(r.count)} pesan  ${bar}`;
  }).join('\n┃\n');

  const totalPesan = ranking.reduce((acc, r) => acc + r.count, 0);
  const groupName  = meta.subject || 'Grup';

  await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

  await conn.sendMessage(
    m.chat,
    {
      text:
        `╭━━━〔 *📊 TOTAL CHAT ${groupName.toUpperCase()}* 〕━━━⬣\n` +
        `┃\n` +
        `┃ 👥 *Member*       : ${ranking.length} orang\n` +
        `┃ 💬 *Total Pesan*  : ${formatNumber(totalPesan)}\n` +
        `┃\n` +
        `┣━━━〔 *🏆 RANKING* 〕\n` +
        `┃\n` +
        listText + '\n' +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣`,
      mentions,
    },
    { quoted: m }
  );
};

handler.help    = ['totalchat'];
handler.tags    = ['group'];
handler.command = /^totalchat$/i;
handler.group   = true;

export default handler;
