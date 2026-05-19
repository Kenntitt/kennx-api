import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGINS_DIR = path.join(__dirname, '..');

// Folder yang valid sesuai tags
const VALID_FOLDERS = ['ai', 'download', 'fun', 'group', 'info', 'owner', 'random', 'search', 'stalker', 'sticker', 'tools', 'premium', 'games'];

const handler = async (m, { conn, args }) => {
  // Harus reply pesan
  if (!m.quoted) return m.reply('❌ Reply pesan yang berisi code plugin dulu!');

  // Ambil nama file dari args
  const filename = args[0]?.toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (!filename) return m.reply('❌ Masukkan nama file plugin!\nContoh: *.sfp namafitur*');

  // Ambil isi code dari quoted message
  const code = m.quoted.text || m.quoted.body || '';
  if (!code.trim()) return m.reply('❌ Pesan yang di-reply tidak berisi teks/code!');

  // Deteksi folder dari handler.tags di dalam code
  let targetFolder = 'tools'; // default fallback
  const tagsMatch = code.match(/handler\.tags\s*=\s*\[?['"`]([a-zA-Z]+)['"`]\]?/);
  if (tagsMatch) {
    const tag = tagsMatch[1].toLowerCase();
    if (VALID_FOLDERS.includes(tag)) {
      targetFolder = tag;
    }
  }

  const targetDir = path.join(PLUGINS_DIR, targetFolder);
  const filePath  = path.join(targetDir, `${filename}.js`);

  // Pastikan folder ada
  if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

  // Cek kalau file sudah ada
  const isUpdate = fs.existsSync(filePath);

  // Simpan file
  fs.writeFileSync(filePath, code, 'utf-8');

  const status = isUpdate ? '♻️ *Diperbarui*' : '✅ *Disimpan*';
  await m.reply(
    `${status}\n\n` +
    `📁 *File:* plugins/${targetFolder}/${filename}.js\n` +
    `📂 *Folder:* ${targetFolder}\n` +
    `📝 *Size:* ${Buffer.byteLength(code, 'utf-8')} bytes\n\n` +
    `> Plugin langsung aktif via hot-reload 🔥`
  );
};

handler.help    = ['sfp <namafile>'];
handler.tags    = ['owner'];
handler.command = /^sfp$/i;
handler.owner   = true;
export default handler;
