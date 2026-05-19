// KennBot - XNXX Download Plugin
// Code by KennDev jangan hapus/jual credit

import axios from 'axios';
import { wrapper } from 'axios-cookiejar-support';
import { CookieJar } from 'tough-cookie';

// ── Axios instance dengan cookie jar ─────────────────────────────
const jar    = new CookieJar();
const client = wrapper(axios.create({
  jar,
  timeout: 30000,
  headers: {
    'User-Agent'     : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept'         : 'application/json, text/plain, */*',
    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    'Referer'        : 'https://api.deline.web.id/',
  },
}));

// ── Helpers ───────────────────────────────────────────────────────
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function fetchWithRetry(url, maxRetries = 6, delayMs = 9000) {
  let lastError;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const { data } = await client.get(url);
      if (data?.status && data?.result) return data;
      throw new Error(`API response invalid (attempt ${attempt})`);
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        console.log(`[xnxxd] Retry ${attempt}/${maxRetries} dalam ${delayMs / 1000}s`);
        await sleep(delayMs);
      }
    }
  }
  throw lastError;
}

async function downloadToBuffer(url) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 60000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  });
  return Buffer.from(res.data);
}

// ── Handler utama ─────────────────────────────────────────────────
const handler = async (m, { conn, usedPrefix, command, text }) => {
  const query = text?.trim();
  if (!query) {
    return m.reply(
      `┌─⭓「 *XNXX DOWNLOAD* 」\n│\n│ Download video dari XNXX\n│\n│ Contoh:\n│ ${usedPrefix + command} https://xnxx.com/videoxxxx\n└───────────────⭓`
    );
  }

  const urlMatch  = query.match(/https?:\/\/\S+/);
  const validLink = urlMatch ? urlMatch[0] : query;

  await m.react('⏳');
  await m.reply(global.wait);

  try {
    const apiUrl   = `https://api.deline.web.id/downloader/xnxx?url=${encodeURIComponent(validLink)}`;
    const response = await fetchWithRetry(apiUrl);
    const result   = response.result;

    const videoUrl = result?.files?.high || result?.files?.low;
    if (!videoUrl) {
      await m.react('❌');
      return m.reply('❌ _Video tidak tersedia untuk didownload._');
    }

    const videoBuffer = await downloadToBuffer(videoUrl);
    const caption =
      `┌─⭓「 *XNXX DOWNLOAD* 」\n` +
      `│ 🎬 ${result.title || 'XNXX Video'}\n` +
      `│ ⏱ Durasi: ${result.duration || '-'}\n` +
      `└───────────────⭓\n\n` +
      `> ${global.wm}`;

    await conn.sendMessage(m.chat, {
      video  : videoBuffer,
      caption: caption,
    }, { quoted: m });

    await m.react('✅');

  } catch (err) {
    console.error('[xnxxd] Error:', err.message);
    await m.react('❌');
    await m.reply(`${global.eror}\n\n_${err.message}_`);
  }
};

handler.help    = ['xnxxd <url>'];
handler.tags    = ['premium'];
handler.command = /^xnxxd$/i;
handler.premium = true;
handler.limit   = true;

export default handler;