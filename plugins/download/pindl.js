// plugins/download/pindl.js
// KennBot - Pinterest Video Downloader
// Developed by KennDev

import axios from 'axios';

const API_URL = 'https://api.nexray.web.id/downloader/pinterest';

function isValidPinterestUrl(url) {
  return /pinterest\.(com|co\.uk|fr|de|es|it|pt|jp|kr|au|ca|nz|se|dk|no|fi|nl|be|at|ch|mx|br|ar|cl|co|pe|in|id|ph|sg|my|th|vn)\//i.test(url)
    || /pin\.it\//i.test(url);
}

const handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim();

  if (!url || !isValidPinterestUrl(url)) {
    return m.reply(
      `⚠️ _Format penggunaan:_\n\n` +
      `💬 Contoh: *${usedPrefix + command} https://www.pinterest.com/pin/xxxxx*`
    );
  }

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  m.reply('_⏳ Mengunduh konten Pinterest..._');

  try {
    const { data: res } = await axios.get(API_URL, {
      params: { url },
      timeout: 30000,
    });

    if (!res?.status || (!res?.result?.video && !res?.result?.image)) {
      throw new Error('Konten tidak ditemukan atau link tidak valid.');
    }

    const { title, author, video: videoUrl, image: imageUrl } = res.result;

    const caption =
      `🎨 *Pinterest Downloader*\n\n` +
      (title  ? `📝 ${title}\n`  : '') +
      (author ? `👤 ${author}\n` : '');

    if (videoUrl) {
      // ── VIDEO ──
      const { data: videoData } = await axios.get(videoUrl, {
        responseType: 'arraybuffer',
        timeout: 60000,
      });
      const videoBuf = Buffer.from(videoData);
      if (videoBuf.length < 100) throw new Error('Gagal mengunduh video, file terlalu kecil.');

      await conn.sendMessage(m.chat, {
        video: videoBuf,
        mimetype: 'video/mp4',
        caption,
      }, { quoted: m });

    } else {
      // ── GAMBAR ──
      const { data: imgData } = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
      });
      const imgBuf = Buffer.from(imgData);
      if (imgBuf.length < 100) throw new Error('Gagal mengunduh gambar, file terlalu kecil.');

      await conn.sendMessage(m.chat, {
        image: imgBuf,
        caption,
      }, { quoted: m });
    }

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

  } catch (e) {
    console.error('[pindl]', e.message);
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
    m.reply(`❌ _Gagal download Pinterest._\n_Detail: ${e.message}_`);
  }
};

handler.help    = ['pindl <url pinterest>'];
handler.tags    = ['downloader'];
handler.command = /^pindl$/i;
handler.limit   = true;

export default handler;