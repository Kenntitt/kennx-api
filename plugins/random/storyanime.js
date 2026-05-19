// plugins/anime/storyanime.js
// KennBot - Story Anime
// Developed by KennDev

import axios from 'axios';

const handler = async (m, { conn }) => {
  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  m.reply('_⏳ Mengambil story anime..._');

  try {
    const { data } = await axios.get('https://api.betabotz.eu.org/api/download/storyanime', {
      params: { apikey: global.apikey },
      timeout: 15000,
      validateStatus: () => true,
    });

    if (!data?.status || !data?.result?.url) {
      throw new Error(data?.message || 'Response API tidak valid');
    }

    const { title, url } = data.result;

    const videoRes = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 60000,
      validateStatus: () => true,
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });

    if (!videoRes.data || videoRes.data.byteLength < 100) {
      throw new Error('Gagal download video');
    }

    await conn.sendMessage(m.chat, {
      video: Buffer.from(videoRes.data),
      mimetype: 'video/mp4',
      caption:
        `🎌 *Story Anime*\n\n` +
        `📌 ${title || 'Anime Video Status'}\n\n` +
        `_Powered by ${global.namebot}_`,
    }, { quoted: m });

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

  } catch (e) {
    console.error('[storyanime]', e.message);
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
    m.reply(`❌ _Gagal mengambil story anime._\n_Detail: ${e.message}_`);
  }
};

handler.help    = ['storyanime'];
handler.tags    = ['random'];
handler.command = /^(storyanime|sa)$/i;
handler.limit   = true;

export default handler;