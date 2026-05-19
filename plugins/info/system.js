// plugins/info/sysinfo.js
// ayanaMD by KennDev — Canvas System Monitor

import { createCanvas } from 'canvas';
import os from 'os';
import moment from 'moment-timezone';

// ── Utils (inline, ganti lib/utils.js) ───────────────────────────────────────
function getCurrentTime() {
  return moment.tz('Asia/Jakarta').format('HH:mm:ss');
}
function getCurrentDate() {
  return moment.tz('Asia/Jakarta').format('DD/MM/YYYY');
}
function getGreeting() {
  const h = parseInt(moment.tz('Asia/Jakarta').format('HH'));
  if (h >= 5  && h < 12) return 'Pagi';
  if (h >= 12 && h < 15) return 'Siang';
  if (h >= 15 && h < 18) return 'Sore';
  return 'Malam';
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmtUptime(s) {
  const d  = Math.floor(s / 86400);
  const h  = Math.floor((s % 86400) / 3600);
  const m  = Math.floor((s % 3600) / 60);
  const sc = Math.floor(s % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${sc}s`;
  if (m > 0) return `${m}m ${sc}s`;
  return `${sc}s`;
}

function fmtBytes(bytes) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function getCpuUsage() {
  const cpus = os.cpus();
  if (!cpus?.length) return 0;
  let idle = 0, total = 0;
  for (const cpu of cpus) {
    for (const t in cpu.times) total += cpu.times[t];
    idle += cpu.times.idle;
  }
  return Math.round((1 - idle / total) * 100);
}

function cpuModel() {
  const m = os.cpus()?.[0]?.model?.trim() || 'Unknown';
  return m.length > 28 ? m.slice(0, 26) + '…' : m;
}

function pingColor(ms) {
  if (ms <= 100) return { color: '#22c55e', label: 'EXCELLENT' };
  if (ms <= 400) return { color: '#eab308', label: 'GOOD' };
  if (ms <= 800) return { color: '#f97316', label: 'FAIR' };
  return               { color: '#ef4444', label: 'POOR' };
}

function pctColor(pct) {
  if (pct < 50) return '#22c55e';
  if (pct < 80) return '#eab308';
  return '#ef4444';
}

// ── Canvas helpers ────────────────────────────────────────────────────────────
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawGauge(ctx, cx, cy, radius, pct, color, label, valueText) {
  const startAngle = Math.PI * 0.75;
  const endAngle   = Math.PI * 2.25;
  const fillAngle  = startAngle + (endAngle - startAngle) * (pct / 100);

  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth   = 12;
  ctx.lineCap     = 'round';
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur  = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, fillAngle);
  ctx.strokeStyle = color;
  ctx.lineWidth   = 12;
  ctx.lineCap     = 'round';
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle    = '#ffffff';
  ctx.font         = 'bold 20px monospace';
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(valueText, cx, cy - 6);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font      = '11px sans-serif';
  ctx.fillText(label, cx, cy + 14);
}

function drawBar(ctx, x, y, w, h, pct, color) {
  ctx.globalAlpha = 0.15;
  ctx.fillStyle   = '#ffffff';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const fillW = Math.max((w * pct) / 100, h);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur  = 8;
  ctx.fillStyle   = color;
  roundRect(ctx, x, y, fillW, h, h / 2);
  ctx.fill();
  ctx.restore();
}

function drawSection(ctx, x, y, w, title, accentColor) {
  ctx.globalAlpha = 0.12;
  ctx.fillStyle   = accentColor;
  roundRect(ctx, x, y, w, 28, 8);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = accentColor + '55';
  ctx.lineWidth   = 1;
  roundRect(ctx, x, y, w, 28, 8);
  ctx.stroke();

  ctx.fillStyle  = accentColor;
  ctx.beginPath();
  ctx.arc(x + 14, y + 14, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle    = '#ffffff';
  ctx.font         = 'bold 13px sans-serif';
  ctx.textAlign    = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 26, y + 14);
}

// ── Build card ────────────────────────────────────────────────────────────────
async function buildMonitorCard({ ping, memPct, memUsed, memTotal, procMem, cpuPct, botName, time, date, pushName }) {
  const W = 880, H = 580;
  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#080b14';
  ctx.fillRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = 'rgba(0,255,128,0.04)';
  ctx.lineWidth   = 1;
  for (let x = 0; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Glow blobs
  [
    { x: 200, y: 200, r: 200, c: '#00ff88', a: 0.06 },
    { x: 650, y: 150, r: 180, c: '#0ea5e9', a: 0.06 },
    { x: 750, y: 450, r: 150, c: '#a855f7', a: 0.05 },
    { x: 100, y: 500, r: 120, c: '#ef4444', a: 0.04 },
  ].forEach(({ x, y, r, c, a }) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  });

  // Borders
  ctx.strokeStyle = 'rgba(0,255,128,0.3)';
  ctx.lineWidth   = 2;
  roundRect(ctx, 16, 16, W - 32, H - 32, 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,255,128,0.08)';
  ctx.lineWidth   = 1;
  roundRect(ctx, 22, 22, W - 44, H - 44, 17);
  ctx.stroke();

  // Header
  ctx.fillStyle = 'rgba(0,255,128,0.08)';
  roundRect(ctx, 22, 22, W - 44, 56, 17);
  ctx.fill();

  [['#ef4444', 46], ['#eab308', 70], ['#22c55e', 94]].forEach(([c, x]) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x, 50, 8, 0, Math.PI * 2); ctx.fill();
  });

  ctx.fillStyle    = '#00ff88';
  ctx.font         = 'bold 20px monospace';
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`[ ${botName.toUpperCase()} — SYSTEM MONITOR ]`, W / 2, 50);

  ctx.fillStyle = 'rgba(0,255,128,0.6)';
  ctx.font      = '13px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${time} WIB  •  ${date}`, W - 36, 50);

  // Gauges
  drawSection(ctx, 36, 90, 620, 'PERFORMANCE GAUGES', '#00ff88');
  const gaugeY = 155, gaugeR = 52;
  [
    { cx: 155, label: 'PING',    pct: Math.min(100, Math.round(ping / 15)),                          value: `${ping}ms`,       color: pingColor(ping).color },
    { cx: 305, label: 'MEMORY',  pct: memPct,                                                         value: `${memPct}%`,      color: pctColor(memPct) },
    { cx: 455, label: 'CPU',     pct: cpuPct,                                                         value: `${cpuPct}%`,      color: pctColor(cpuPct) },
    { cx: 605, label: 'PROCESS', pct: Math.round((procMem / os.totalmem()) * 100),                   value: fmtBytes(procMem), color: '#a855f7' },
  ].forEach(({ cx, label, pct, value, color }) => drawGauge(ctx, cx, gaugeY, gaugeR, pct, color, label, value));

  // Ping status label
  const ps = pingColor(ping);
  ctx.save();
  ctx.shadowColor  = ps.color;
  ctx.shadowBlur   = 10;
  ctx.fillStyle    = ps.color;
  ctx.font         = 'bold 11px monospace';
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`● ${ps.label}`, 155, gaugeY + gaugeR + 22);
  ctx.restore();

  // Right panel — Bot info
  const rpx = 680, rpy = 90, rpw = 178;
  drawSection(ctx, rpx, rpy, rpw, 'BOT INFO', '#0ea5e9');
  [
    ['BOT',    botName],
    ['NODE',   process.version],
    ['OS',     `${os.platform()}/${os.arch()}`],
    ['CORES',  `${os.cpus()?.length || 1} core`],
    ['SYS UP', fmtUptime(os.uptime())],
    ['BOT UP', fmtUptime(process.uptime())],
  ].forEach(([label, value], i) => {
    const ry = rpy + 44 + i * 28;
    ctx.fillStyle    = 'rgba(255,255,255,0.35)';
    ctx.font         = '11px monospace';
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, rpx + 10, ry);
    ctx.fillStyle = '#0ea5e9';
    ctx.font      = 'bold 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(value.length > 12 ? value.slice(0, 11) + '…' : value, rpx + rpw - 10, ry);
  });

  // Memory section
  const memSecY = 230;
  drawSection(ctx, 36, memSecY, 620, 'MEMORY USAGE', '#0ea5e9');
  [
    { label: 'System RAM',  used: memUsed,  total: memTotal, pct: memPct,                                  color: pctColor(memPct) },
    { label: 'Bot Process', used: procMem,  total: memTotal, pct: Math.round(procMem / memTotal * 100),   color: '#a855f7' },
  ].forEach(({ label, used, total, pct, color }, i) => {
    const my = memSecY + 44 + i * 60;
    ctx.fillStyle    = 'rgba(255,255,255,0.55)';
    ctx.font         = '13px sans-serif';
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, 48, my);
    ctx.fillStyle = color;
    ctx.font      = 'bold 13px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${fmtBytes(used)} / ${fmtBytes(total)}  (${pct}%)`, 648, my);
    drawBar(ctx, 48, my + 8, 606, 10, pct, color);
  });

  // CPU section
  const cpuSecY = 380;
  drawSection(ctx, 36, cpuSecY, 620, 'CPU INFO', '#f97316');
  [
    ['MODEL',  cpuModel()],
    ['CORES',  `${os.cpus()?.length || 1} logical cores`],
    ['USAGE',  `${cpuPct}%`],
  ].forEach(([label, value], i) => {
    const cy2 = cpuSecY + 44 + i * 26;
    ctx.fillStyle    = 'rgba(255,255,255,0.35)';
    ctx.font         = '12px sans-serif';
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, 48, cy2);
    ctx.fillStyle = '#f97316';
    ctx.font      = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(value, 648, cy2);
  });

  drawBar(ctx, 48, cpuSecY + 124, 606, 10, cpuPct, pctColor(cpuPct));
  ctx.fillStyle    = 'rgba(255,255,255,0.3)';
  ctx.font         = '11px monospace';
  ctx.textAlign    = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`${cpuPct}% utilized`, 648, cpuSecY + 120);

  // Footer
  ctx.fillStyle = 'rgba(0,255,128,0.06)';
  roundRect(ctx, 22, H - 62, W - 44, 40, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,255,128,0.15)';
  ctx.lineWidth   = 1;
  roundRect(ctx, 22, H - 62, W - 44, 40, 12);
  ctx.stroke();

  ctx.fillStyle    = 'rgba(0,255,128,0.5)';
  ctx.font         = '12px monospace';
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `Selamat ${getGreeting()}, ${pushName}!  •  ${botName} System Monitor  •  Powered by KennDev`,
    W / 2, H - 42
  );

  return canvas.toBuffer('image/png');
}

// ── Handler ───────────────────────────────────────────────────────────────────
const handler = async (m, { conn }) => {
  // Ukur ping dengan react dulu
  const start = Date.now();
  await conn.sendMessage(m.chat, { react: { text: '📡', key: m.key } });
  const ping = Date.now() - start;

  const totalMem = os.totalmem();
  const usedMem  = totalMem - os.freemem();
  const memPct   = Math.round((usedMem / totalMem) * 100);
  const procMem  = process.memoryUsage().rss;
  const cpuPct   = getCpuUsage();
  const ps       = pingColor(ping);

  // Ambil pushName dari nama kontak WA
  const pushName = (await conn.getName(m.sender)) || 'User';

  try {
    const card = await buildMonitorCard({
      ping,
      memPct,
      memUsed : usedMem,
      memTotal: totalMem,
      procMem,
      cpuPct,
      botName : global.namebot || 'ayanaMD',
      time    : getCurrentTime(),
      date    : getCurrentDate(),
      pushName,
    });

    const pingEmoji = ps.color === '#22c55e' ? '🟢'
                    : ps.color === '#eab308' ? '🟡'
                    : ps.color === '#f97316' ? '🟠' : '🔴';

    const caption = [
      `╭━━━〔 *📡 SYSTEM MONITOR* 〕━━━⬣`,
      `┃`,
      `┃ 🌐 *NETWORK*`,
      `┃ ${pingEmoji} Ping   : *${ping}ms* — *${ps.label}*`,
      `┃`,
      `┃ 💾 *MEMORY*`,
      `┃ System  : *${fmtBytes(usedMem)} / ${fmtBytes(totalMem)}* (${memPct}%)`,
      `┃ Process : *${fmtBytes(procMem)}*`,
      `┃`,
      `┃ 🖥️ *CPU*`,
      `┃ Model   : *${cpuModel()}*`,
      `┃ Cores   : *${os.cpus()?.length || 1} core*`,
      `┃ Usage   : *${cpuPct}%*`,
      `┃`,
      `┃ ⚙️ *SYSTEM*`,
      `┃ OS      : *${os.platform()} (${os.arch()})*`,
      `┃ Node.js : *${process.version}*`,
      `┃ Sys Up  : *${fmtUptime(os.uptime())}*`,
      `┃ Bot Up  : *${fmtUptime(process.uptime())}*`,
      `┃`,
      `┃ 🕐 *${getCurrentTime()} WIB  •  📅 ${getCurrentDate()}*`,
      `┃`,
      `┃ _Selamat ${getGreeting()}, ${pushName}! 👋_`,
      `╰━━━━━━━━━━━━━━━━━━⬣`,
      `> ${global.wm}`,
    ].join('\n');

    await conn.sendMessage(m.chat, { image: card, mimetype: 'image/png', caption }, { quoted: m });
    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

  } catch (err) {
    console.error('[sysinfo] Canvas error:', err.message);
    // Fallback teks jika canvas gagal
    await m.reply(
      `╔══════════════════════╗\n` +
      `║  📡 *SYSTEM MONITOR*  ║\n` +
      `╚══════════════════════╝\n\n` +
      `${ps.color === '#22c55e' ? '🟢' : '🔴'} *Ping* : ${ping}ms — ${ps.label}\n` +
      `💾 RAM  : ${fmtBytes(usedMem)} / ${fmtBytes(totalMem)} (${memPct}%)\n` +
      `🖥️ CPU  : ${cpuPct}%\n` +
      `⚡ Bot  : ${fmtUptime(process.uptime())}\n` +
      `> ${global.wm}`
    );
    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
  }
};

handler.help    = ['sysinfo'];
handler.tags    = ['info'];
handler.command = /^(sysinfo|system|monitor)$/i;

export default handler;