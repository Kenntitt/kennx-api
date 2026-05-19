// plugins/info/owner.js
// ayanaMD by KennDev

const handler = async (m, { conn }) => {
  const ownerNumbers = global.owner || [];

  if (!ownerNumbers.length) {
    return m.reply('⚠️ _Owner belum dikonfigurasi._');
  }

  // Pesan info dulu
  await conn.sendMessage(
    m.chat,
    {
      text:
        `╭━━━〔 *📞 HUBUNGI OWNER* 〕━━━⬣\n` +
        `┃\n` +
        `┃ 👑 *Owner* : ${global.nameowner}\n` +
        `┃ 🤖 *Bot*   : ${global.namebot}\n` +
        `┃\n` +
        `┃ _Kontak owner dikirim di bawah ini._\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━⬣`,
    },
    { quoted: m }
  );

  // Kirim vCard untuk setiap nomor owner
  for (const number of ownerNumbers) {
    const phone = (Array.isArray(number) ? number[0] : number).replace(/\D/g, '');
    if (!phone) continue;

    await conn.sendMessage(
      m.chat,
      {
        contacts: {
          displayName: global.nameowner || 'Owner',
          contacts: [
            {
              vcard:
                `BEGIN:VCARD\n` +
                `VERSION:3.0\n` +
                `FN:${global.nameowner || 'Owner'} (${global.namebot})\n` +
                `TEL;type=CELL;type=VOICE;waid=${phone}:+${phone}\n` +
                `END:VCARD`,
            },
          ],
        },
      },
      { quoted: m }
    );
  }
};

handler.help    = ['owner'];
handler.tags    = ['info'];
handler.command = /^owner$/i;

export default handler;