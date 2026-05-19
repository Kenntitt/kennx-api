const handler = async (m, { conn, text, participants }) => {
  const teks = text || m.quoted?.text || m.quoted?.caption || '';

  // Normalisasi JID — hindari LID (@lid) yang tidak dikenali WA sebagai mention valid
  const mentionJids = participants
    .map(u => {
      // Prioritaskan phoneNumber (JID normal) jika tersedia
      const raw = u.phoneNumber || u.id;
      const jid = conn.getJid ? conn.getJid(raw) : conn.decodeJid(raw);
      // Fallback ke phoneNumber langsung jika getJid masih return @lid
      if (jid.endsWith('@lid') && u.phoneNumber) return u.phoneNumber;
      return jid;
    })
    .filter(jid => jid && !jid.endsWith('@lid'));

  const mention  = { mentions: mentionJids };
  const fkontak  = {
    key    : { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' },
    message: { conversation: '' },
  };

  const mime   = m.mtype || m.quoted?.mtype || '';
  const source = m.mtype ? m : m.quoted;

  if (/image|video|audio|sticker|document/.test(mime) && source) {
    const buf  = await source.download();
    const type = mime.replace('Message', '');
    const opts = { [type]: buf, ...mention };
    if (/image|video|document/.test(mime)) opts.caption = teks;
    if (/audio/.test(mime)) { opts.mimetype = 'audio/mpeg'; opts.ptt = false; }
    return conn.sendMessage(m.chat, opts, { quoted: fkontak });
  }

  conn.sendMessage(m.chat, { text: teks, ...mention }, { quoted: fkontak });
};

handler.help    = ['hidetag <teks/media>'];
handler.tags    = ['group'];
handler.command = /^(hidetag|h|tag)$/i;
handler.group   = true;
handler.admin   = true;

export default handler;
