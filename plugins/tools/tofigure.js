// plugins/tools/tofigure.js
// KennBot - To Figure v3
// Developed by KennDev

import axios from 'axios';
import FormData from 'form-data';
import { uploadToAlfis } from '../../lib/api.js';

const delay   = (ms) => new Promise(res => setTimeout(res, ms));
const API_URL = 'https://api.betabotz.eu.org/api/maker/tofigurev3';

async function uploadToCatbox(buffer) {
  const form = new FormData();
  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', buffer, { filename: 'image.jpg', contentType: 'image/jpeg' });
  const { data } = await axios.post('https://catbox.moe/user/api.php', form, {
    headers: { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' },
    timeout: 60000,
  });
  if (!data || !data.startsWith('https')) throw new Error('Catbox gagal: ' + data);
  return data.trim();
}

async function uploadImage(buffer) {
  try {
    const url = await uploadToAlfis(buffer, 'image/jpeg');
    if (!url || !url.startsWith('https')) throw new Error('URL tidak valid');
    return url;
  } catch {
    // fallback ke catbox
    return await uploadToCatbox(buffer);
  }
}

const handler = async (m, { conn, usedPrefix, command }) => {
  const buf = m.quoted?.mediaType === 'imageMessage'
    ? await m.quoted.download()
    : m.mediaType === 'imageMessage'
    ? await m.download()
    : null;

  if (!buf) return m.reply(`⚠️ Kirim/Balas gambar dengan caption *${usedPrefix + command}*`);

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  m.reply('_⏳ Memproses gambar jadi figure..._');

  try {
    const apikey = global.apikey || global.APIKEY || global.api_key || '';
    if (!apikey) throw new Error('API key belum diset di config.js');

    const imageUrl = await uploadImage(buf);
    console.log('[tofigure] imageUrl:', imageUrl);
    console.log('[tofigure] apikey:', apikey);

    await delay(3000);

    const fullUrl = `${API_URL}?url=${encodeURIComponent(imageUrl)}&apikey=${encodeURIComponent(apikey)}`;
    console.log('[tofigure] fullUrl:', fullUrl);

    const res = await axios.get(fullUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      validateStatus: () => true,
    });

    const contentType = res.headers['content-type'] || '';
    console.log('[tofigure] contentType:', contentType, 'size:', res.data?.byteLength);

    if (contentType.includes('application/json')) {
      const json = JSON.parse(Buffer.from(res.data).toString());
      throw new Error(json.message || 'API error');
    }

    const resultBuf = Buffer.from(res.data);
    if (resultBuf.length < 100) throw new Error('Response kosong dari API.');

    if (contentType.includes('gif') || contentType.includes('video')) {
      await conn.sendMessage(m.chat, {
        document: resultBuf,
        mimetype: contentType,
        fileName: `figure_${Date.now()}`,
        caption: '✨ *Figure berhasil dibuat!*',
      }, { quoted: m });
    } else {
      await conn.sendMessage(m.chat, {
        image: resultBuf,
        caption: '✨ *Figure berhasil dibuat!*',
      }, { quoted: m });
    }

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

  } catch (e) {
    console.error('[tofigure] ERROR:', e.message);
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
    m.reply(`❌ Gagal membuat figure\n\nDetail: ${e.message}`);
  }
};

handler.help    = ['tofigure <balas/kirim gambar>'];
handler.tags    = ['tools'];
handler.command = /^(tofigure|figure|figur)$/i;
handler.limit   = true;

export default handler;