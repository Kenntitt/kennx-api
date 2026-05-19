// KennBot - XNXX Search Plugin
// Code by KennDev jangan hapus/jual credit

import axios from 'axios';

const handler = async (m, { conn, usedPrefix, command, text }) => {
  const query = text?.trim();
  if (!query) {
    return m.reply(
      `┌─⭓「 *XNXX SEARCH* 」\n│\n│ Cari video di XNXX\n│\n│ Contoh:\n│ ${usedPrefix + command} dogy style\n└───────────────⭓`
    );
  }

  await m.react('🔎');
  await m.reply(global.wait);

  try {
    const { data } = await axios.get('https://api.deline.web.id/search/xnxx', {
      params : { q: query },
      timeout: 20000,
    });

    if (!data.status || !data.result?.length) {
      await m.react('❌');
      return m.reply('❌ _Tidak ada hasil ditemukan._');
    }

    let out = `┌─⭓「 *XNXX SEARCH* 」\n`;
    out    += `│ 🔍 Query: *${query}*\n`;
    out    += `└───────────────⭓\n\n`;

    data.result.slice(0, 30).forEach((item, i) => {
      out += `*${i + 1}. ${item.title}*\n`;
      out += `📌 ${item.info || '-'}\n`;
      out += `🔗 ${item.link}\n\n`;
    });

    out += `> ${global.wm}`;

    await conn.sendMessage(
      m.chat,
      {
        text: out,
        contextInfo: {
          externalAdReply: {
            title      : global.namebot,
            body       : `v${global.version} by ${global.author}`,
            thumbnailUrl: global.thumb,
            mediaType  : 1,
            renderLargerThumbnail: true,
          },
        },
      },
      { quoted: m }
    );

    await m.react('✅');

  } catch (err) {
    console.error('[xnxxs] Error:', err.message);
    await m.react('❌');
    await m.reply(`${global.eror}\n\n_${err.message}_`);
  }
};

handler.help    = ['xnxxs <query>'];
handler.tags    = ['premium'];
handler.command = /^xnxxs$/i;
handler.premium = true;
handler.limit   = true;

export default handler;