// plugins/tools/hdvid.js
// ayanaMD by KennDev — HD Video Upscaler

import axios from 'axios';
import FormData from 'form-data';

const delay = (ms) => new Promise(r => setTimeout(r, ms));

const VALID_RES  = ['hd', 'fullhd', '2k', '4k'];
const DEFAULT_RES = 'hd';

// ── Upload buffer ke Catbox → URL ─────────────────────────────────────────────
async function uploadToCatbox(buffer, filename = 'video.mp4') {
  const form = new FormData();
  form.append('reqtype', 'fileupload');
  form.append('fileToUpload', buffer, { filename, contentType: 'video/mp4' });

  const { data } = await axios.post('https://catbox.moe/user/api.php', form, {
    headers         : { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' },
    timeout         : 60_000,
    maxBodyLength   : Infinity,
    maxContentLength: Infinity,
  });

  if (!data?.trim().startsWith('https')) throw new Error(`Upload Catbox gagal: ${data}`);
  return data.trim();
}

// ── Ekstrak URL hasil dari response API ───────────────────────────────────────
function extractResultUrl(data) {
  if (!data) return null;
  const candidates = [
    data?.result, data?.data?.result, data?.data?.url,
    data?.url, data?.output, data?.video,
    data?.data?.video, data?.data?.output,
  ];
  return candidates.find(c => c && typeof c === 'string' && c.startsWith('http')) || null;
}

// ── Handler ───────────────────────────────────────────────────────────────────
const handler = async (m, { conn, text, usedPrefix, command }) => {
  const isVideo       = m.mtype === 'videoMessage';
  const quotedIsVideo = m.quoted?.mtype === 'videoMessage';

  if (!isVideo && !quotedIsVideo) {
    return m.reply(
      `╭━━━〔 *🎬 HD VIDEO* 〕━━━⬣\n` +
      `┃\n` +
      `┃ ⚠️ Reply/kirim video dengan caption:\n` +
      `┃ *${usedPrefix + command} <resolusi>*\n` +
      `┃\n` +
      `┃ 📊 *Pilihan Resolusi:*\n` +
      `┃ • ${usedPrefix + command} hd\n` +
      `┃ • ${usedPrefix + command} fullhd\n` +
      `┃ • ${usedPrefix + command} 2k\n` +
      `┃ • ${usedPrefix + command} 4k\n` +
      `┃\n` +
      `╰━━━━━━━━━━━━━━━━━━⬣`
    );
  }

  const resolusi = VALID_RES.includes(text?.trim().toLowerCase())
    ? text.trim().toLowerCase()
    : DEFAULT_RES;

  await m.react('⏳');
  await m.reply(`⏳ _Sedang memproses video ke resolusi *${resolusi.toUpperCase()}*..._\n_Harap tunggu, proses ini bisa memakan waktu._`);

  try {
    // 1. Download video → buffer (pakai m.download() bawaan serialize.js)
    let buffer;
    if (quotedIsVideo) {
      buffer = await m.quoted.download();
    } else {
      buffer = await m.download();
    }

    if (!buffer || buffer.byteLength === 0)          throw new Error('File video kosong');
    if (buffer.byteLength > 50 * 1024 * 1024)        throw new Error('Video terlalu besar (maks 50MB)');

    // 2. Upload ke Catbox
    const videoUrl = await uploadToCatbox(buffer);
    console.log('[hdvid] Catbox URL:', videoUrl);

    // 3. Request API dengan retry 2x
    let apiData = null, lastErr = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const { data } = await axios.get('https://api.nexray.web.id/tools/v1/hdvideo', {
          params : { url: videoUrl, resolusi },
          headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
          timeout: 300_000, // 5 menit
        });
        apiData = data;
        break;
      } catch (e) {
        lastErr = e;
        console.log(`[hdvid] Attempt ${attempt} gagal:`, e.message);
        if (attempt < 2) await delay(5_000);
      }
    }

    if (!apiData) throw new Error(`API tidak merespons: ${lastErr?.message}`);

    const resultUrl = extractResultUrl(apiData);
    if (!resultUrl) throw new Error(`API tidak mengembalikan URL: ${JSON.stringify(apiData)}`);

    // 4. Kirim hasil
    await delay(3_000);
    await conn.sendMessage(m.chat, {
      video  : { url: resultUrl },
      caption:
        `╭━━━〔 *🎬 HD VIDEO BERHASIL* 〕━━━⬣\n` +
        `┃\n` +
        `┃ ✅ Video berhasil diupscale!\n` +
        `┃ 📊 Resolusi : *${resolusi.toUpperCase()}*\n` +
        `┃ ✨ Aspect ratio tetap terjaga\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣\n> ${global.wm}`,
    }, { quoted: m });

    await m.react('✅');

  } catch (err) {
    console.error('[hdvid] Error:', err.message);
    await m.react('❌');
    await m.reply(`❌ _Gagal memproses HD Video._\n\n_Detail: ${err.message}_`);
  }
};

handler.help    = ['hdvid <resolusi>', 'hdvideo <resolusi>'];
handler.tags    = ['tools'];
handler.command = /^(hdvid|hdvideo)$/i;
handler.limit   = 2;

export default handler;