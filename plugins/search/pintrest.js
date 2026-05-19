// plugins/search/pinterest.js
// KennBot - Pinterest Search
// Developed by KennDev

import axios from 'axios';
import { downloadFile } from '../../lib/api.js';

const delay = (ms) => new Promise(r => setTimeout(r, ms));

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) return m.reply(`_⚠️ Format Penggunaan:_\n\n_💬 Contoh: *${usedPrefix + command} anime girl*_`);

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

  try {
    const { data: res } = await axios.get(`https://api.deline.web.id/search/pinterest?q=${encodeURIComponent(text.trim())}`, {
      timeout: 15000,
    });

    if (!res?.status || !res?.data?.length) {
      throw new Error('Tidak ada hasil untuk pencarian tersebut.');
    }

    const picked = res.data.sort(() => 0.5 - Math.random()).slice(0, 5);

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

    for (const item of picked) {
      try {
        const buf = await downloadFile(item.image);
        await conn.sendMessage(m.chat, {
          image: buf,
          caption: item.caption ? `📌 ${item.caption}` : '',
        }, { quoted: m });
        await delay(600);
      } catch {}
    }

  } catch (e) {
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
    m.reply(`❌ _Gagal mencari gambar Pinterest._\n\n_Detail: ${e.message}_`);
  }
};

handler.help    = ['pinterest <query>'];
handler.tags    = ['search'];
handler.command = /^(pin|pinterest)$/i;
handler.limit   = true;

export default handler;