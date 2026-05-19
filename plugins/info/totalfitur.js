// plugins/info/totalfitur.js
// KennBot - Total Fitur Plugin
// Developed by KennDev

const handler = async (m, { conn }) => {
  try {
    const plugins = Object.values(global.plugins).filter(Boolean);

    const totalPlugin  = plugins.filter(p => p.command).length;
    const totalCommand = plugins.reduce((acc, p) => {
      if (!p.command) return acc;
      if (Array.isArray(p.command))  return acc + p.command.length;
      if (typeof p.command === 'string') return acc + 1;
      if (p.command instanceof RegExp)   return acc + 1;
      return acc;
    }, 0);

    const categories = {};
    for (const p of plugins) {
      if (!p.command) continue;
      const cat = p.tags?.[0] || 'more';
      if (!categories[cat]) categories[cat] = 0;
      categories[cat]++;
    }

    const catList = Object.entries(categories)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `┃ • ${k.padEnd(12)}: ${v} cmd`)
      .join('\n');

    const text =
      `╭━━━〔 *📊 TOTAL FITUR BOT* 〕━━━⬣\n` +
      `┃\n` +
      `┃ 🧩 *Total Plugin*  : ${totalPlugin}\n` +
      `┃ ⚡ *Total Command* : ${totalCommand}\n` +
      `┃\n` +
      `┣━━━〔 *📁 PER KATEGORI* 〕\n` +
      catList + `\n` +
      `┃\n` +
      `╰━━━━━━━━━━━━━━━━━━⬣`;

    await conn.sendMessage(
      m.chat,
      {
        text,
        contextInfo: {
          externalAdReply: {
            title: '📊 Total Fitur Bot',
            body: global.wm,
            thumbnailUrl: global.thumb,
            mediaType: 1,
          },
        },
      },
      { quoted: m }
    );
  } catch (e) {
    console.error('[totalfitur] Error:', e.message);
    m.reply('❌ _Gagal menghitung fitur bot._');
  }
};

handler.help    = ['totalfitur'];
handler.tags    = ['info'];
handler.command = /^(totalfitur|totalcmd)$/i;

export default handler;