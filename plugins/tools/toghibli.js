// plugins/tools/toghibli.js
// KennBot - To Ghibli Style
// Developed by KennDev

import axios from 'axios';
import { uploadToAlfis } from '../../lib/api.js';

const delay = (ms) => new Promise(r => setTimeout(r, ms));

const handler = async (m, { conn, usedPrefix, command }) => {
  const buf = m.quoted?.mediaType === 'imageMessage'
    ? await m.quoted.download()
    : m.mediaType === 'imageMessage'
    ? await m.download()
    : null;

  if (!buf) return m.reply(`⚠️ Kirim/Balas gambar dengan caption *${usedPrefix + command}*`);

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  m.reply('_⏳ Mengubah ke style Ghibli..._');

  try {
    const imageUrl = await uploadToAlfis(buf, 'image/jpeg');
    await delay(3000);

    const fullUrl = `https://api.betabotz.eu.org/api/maker/jadighibili?url=${encodeURIComponent(imageUrl)}&apikey=${encodeURIComponent(global.apikey || '')}`;

    const res = await axios.get(fullUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      validateStatus: () => true,
    });

    const contentType = res.headers['content-type'] || '';

    if (contentType.includes('application/json')) {
      const json = JSON.parse(Buffer.from(res.data).toString());
      throw new Error(json.message || 'API error');
    }

    const resultBuf = Buffer.from(res.data);
    if (resultBuf.length < 100) throw new Error('Response kosong dari API.');

    await conn.sendMessage(m.chat, {
      image: resultBuf,
      caption: '✨ *Berhasil jadi Ghibli style!*',
    }, { quoted: m });

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

  } catch (e) {
    console.error('[toghibli]', e.message);
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
    m.reply(`❌ Gagal membuat Ghibli\n\nDetail: ${e.message}`);
  }
};

handler.help    = ['toghibli <balas/kirim gambar>'];
handler.tags    = ['tools'];
handler.command = /^(toghibli|ghibli)$/i;
handler.limit   = true;

export default handler;