// KennBot - HD/Upscale Gambar Plugin
// Developed by KennDev

import axios from 'axios';
import FormData from 'form-data';

const API_URL = 'https://api.deline.web.id/tools/hd';
const delay   = (ms) => new Promise(r => setTimeout(r, ms));

async function uploadToCatbox(buffer) {
  const form = new FormData();
  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', buffer, { filename: 'image.jpg', contentType: 'image/jpeg' });
  const { data } = await axios.post('https://catbox.moe/user/api.php', form, {
    headers         : { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' },
    timeout         : 60000,
    maxBodyLength   : Infinity,
    maxContentLength: Infinity,
  });
  if (!data?.startsWith('https')) throw new Error('Upload Catbox gagal.');
  return data.trim();
}

async function fetchWithRetry(url, maxRetries = 3, delayMs = 5000) {
  let lastErr;
  for (let i = 1; i <= maxRetries; i++) {
    try {
      const res = await axios.get(url, {
        responseType  : 'arraybuffer',
        timeout       : 120000,
        headers       : { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        maxRedirects  : 10,
        validateStatus: () => true,
      });
      return res;
    } catch (e) {
      lastErr = e;
      console.log(`[hd] Attempt ${i}/${maxRetries} gagal: ${e.message}`);
      if (i < maxRetries) await delay(delayMs);
    }
  }
  throw lastErr;
}

const handler = async (m, { conn, usedPrefix, command }) => {
  const isImage       = m.mediaType === 'imageMessage';
  const quotedIsImage = m.quoted?.mediaType === 'imageMessage';

  if (!isImage && !quotedIsImage) {
    return m.reply(`⚠️ Kirim/Balas gambar dengan caption *${usedPrefix + command}*`);
  }

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  await m.reply('_⏳ Memproses gambar HD... mohon tunggu (maks 2 menit)_');

  try {
    // 1. Download gambar → buffer
    const target = quotedIsImage ? m.quoted : m;
    const buffer = await target.download();

    // 2. Upload ke Catbox
    const imageUrl = await uploadToCatbox(buffer);
    await delay(2000);

    // 3. Request ke API deline dengan retry 3x
    const params = new URLSearchParams();
    params.set('url', imageUrl);
    const response = await fetchWithRetry(`${API_URL}?${params.toString()}`);

    const contentType = response.headers['content-type'] || '';
    if (contentType.includes('application/json')) {
      const json = JSON.parse(Buffer.from(response.data).toString());
      throw new Error(json.message || json.error || 'HD gagal diproses.');
    }
    if (response.data.byteLength < 100) throw new Error('Response tidak valid dari API.');

    // 4. Kirim hasil
    await conn.sendMessage(m.chat, {
      image  : Buffer.from(response.data),
      caption: `✨ Gambar berhasil di-HD!\n> ${global.wm}`,
    }, { quoted: m });

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

  } catch (error) {
    console.error('[hd] Error:', error.message);
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
    await m.reply(`❌ _Gagal memproses gambar._\n\n_Detail: ${error.message}_`);
  }
};

handler.help    = ['hdr'];
handler.tags    = ['tools'];
handler.command = /^hdr$/i;
handler.limit   = 1;
export default handler;