const path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const ASSETS_DIR = path.join(__dirname, '../assets');
const FALLBACK_AVATAR = path.join(ASSETS_DIR, 'nero.png');

let fontsRegistered = false;
function ensureFonts() {
  if (fontsRegistered) return;
  fontsRegistered = true;
  try {
    GlobalFonts.registerFromPath(path.join(ASSETS_DIR, 'bcadash/fonts/Poppins-SemiBold.ttf'), 'PoppinsSemiBold');
    GlobalFonts.registerFromPath(path.join(ASSETS_DIR, 'bcadash/fonts/Inter-Bold.ttf'), 'InterBold');
    GlobalFonts.registerFromPath(path.join(ASSETS_DIR, 'bcadash/fonts/Inter-Medium.ttf'), 'InterMedium');
  } catch (err) {
    console.warn('[LEVEL CANVAS] Gagal register font:', err.message);
  }
}

async function safeLoadAvatar(url) {
  if (url) {
    try {
      return await loadImage(url);
    } catch {}
  }
  return loadImage(FALLBACK_AVATAR);
}

function drawChamferRect(ctx, x, y, w, h, cutTL, cutTR, cutBR, cutBL) {
  ctx.beginPath();
  ctx.moveTo(x + cutTL, y);
  ctx.lineTo(x + w - cutTR, y);
  ctx.lineTo(x + w, y + cutTR);
  ctx.lineTo(x + w, y + h - cutBR);
  ctx.lineTo(x + w - cutBR, y + h);
  ctx.lineTo(x + cutBL, y + h);
  ctx.lineTo(x, y + h - cutBL);
  ctx.lineTo(x, y + cutTL);
  ctx.closePath();
}

function drawCapsule(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function drawTechGrid(ctx, w, h) {
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 180, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.restore();
}

function drawSlashes(ctx, x, y, count, w, h, gap, skew, color, glow = true) {
  ctx.save();
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
  }
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const sx = x + i * (w + gap);
    ctx.beginPath();
    ctx.moveTo(sx + skew, y);
    ctx.lineTo(sx + skew + w, y);
    ctx.lineTo(sx + w, y + h);
    ctx.lineTo(sx, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHudAvatar(ctx, img, cx, cy, r, accent = '#00c8ff') {
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(0, 200, 255, 0.75)';
  ctx.lineWidth = 2.5;
  for (const [start, end] of [[-0.8, 0.4], [1.1, 2.3], [2.7, 3.8], [4.2, 5.1]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r + 18, start, end);
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#090d14';
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function truncateText(ctx, str, maxWidth) {
  let out = String(str || '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0E\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!out) out = 'UNIT';
  if (ctx.measureText(out).width <= maxWidth) return out;
  while (out.length > 1 && ctx.measureText(out + '...').width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + '...';
}

function formatVoiceHours(voiceSeconds = 0) {
  const mins = Math.floor(voiceSeconds / 60);
  if (mins < 60) return `${mins} MNT`;
  return `${(mins / 60).toFixed(1)} JAM`;
}

async function renderRankCard({
  username,
  avatarUrl,
  serverRank,
  globalRank,
  level,
  currentXp,
  neededXp,
  totalXp,
  pct,
  messages,
  voiceSeconds,
  mode = 'server',
  guildName = 'SERVER'
}) {
  ensureFonts();
  const w = 980, h = 320;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#070a10');
  bg.addColorStop(0.5, '#0b111c');
  bg.addColorStop(1, '#070c16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.fillStyle = 'rgba(0, 140, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(220, 0); ctx.lineTo(90, h); ctx.lineTo(0, h);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = 'rgba(0, 212, 255, 0.20)';
  ctx.beginPath();
  ctx.moveTo(760, 0); ctx.lineTo(840, 0); ctx.lineTo(690, h); ctx.lineTo(610, h);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  drawTechGrid(ctx, w, h);

  const fx = 24, fy = 22, fw = w - 48, fh = h - 44;
  ctx.save();
  ctx.shadowColor = '#00b4ff';
  ctx.shadowBlur = 24;
  drawCapsule(ctx, fx, fy, fw, fh, 54);
  const frameGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
  frameGrad.addColorStop(0, '#0c121d');
  frameGrad.addColorStop(0.6, '#121926');
  frameGrad.addColorStop(1, '#090e17');
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#00c8ff';
  ctx.stroke();
  ctx.restore();

  drawCapsule(ctx, fx + 9, fy + 9, fw - 18, fh - 18, 46);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.stroke();

  const avatarImg = await safeLoadAvatar(avatarUrl);
  drawHudAvatar(ctx, avatarImg, 152, 160, 82, '#00c8ff');

  const nx = 270, ny = 48, nw = 635, nh = 64;
  ctx.save();
  drawChamferRect(ctx, nx, ny, nw, nh, 18, 12, 34, 6);
  const nameGrad = ctx.createLinearGradient(nx, ny, nx + nw, ny);
  nameGrad.addColorStop(0, '#182234');
  nameGrad.addColorStop(1, '#0d1420');
  ctx.fillStyle = nameGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0ea5e9';
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(nx + nw - 32, ny + nh - 2);
  ctx.lineTo(nx + nw - 2, ny + nh - 32);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(nx + 28, ny + 43);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  ctx.font = '32px PoppinsSemiBold';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncateText(ctx, username, 370), 0, 0);
  ctx.restore();

  ctx.save();
  drawChamferRect(ctx, nx + nw - 205, ny + 11, 158, 42, 10, 6, 18, 6);
  ctx.fillStyle = 'rgba(0, 180, 255, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '15px InterBold';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('LVL', nx + nw - 186, ny + 38);
  ctx.font = '26px PoppinsSemiBold';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(level), nx + nw - 134, ny + 39);
  ctx.restore();

  const drawStatRow = (yPos, label, val, label2, val2) => {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(270, yPos + 16);
    ctx.lineTo(860, yPos + 16);
    ctx.stroke();

    ctx.save();
    ctx.translate(292, yPos);
    ctx.transform(1, 0, -0.15, 1, 0, 0);
    ctx.font = '17px InterBold';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(label, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = '#00c8ff';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#00c8ff';
    ctx.fillRect(398, yPos - 16, 3, 20);
    ctx.restore();

    ctx.font = '20px PoppinsSemiBold';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(val, 416, yPos);

    ctx.save();
    ctx.translate(545, yPos);
    ctx.transform(1, 0, -0.15, 1, 0, 0);
    ctx.font = '17px InterBold';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(label2, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = '#00c8ff';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#00c8ff';
    ctx.fillRect(652, yPos - 16, 3, 20);
    ctx.restore();

    ctx.font = '20px PoppinsSemiBold';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(val2, 670, yPos);
  };

  drawStatRow(148, 'RANK', `#${serverRank}`, 'PESAN', Number(messages).toLocaleString('en-US'));
  drawStatRow(188, 'XP TOTAL', Number(totalXp).toLocaleString('en-US'), 'VOICE', formatVoiceHours(voiceSeconds));

  const bx = 274, by = 224, bw = 550, bh = 26;
  drawChamferRect(ctx, bx, by, bw, bh, 8, 4, 14, 4);
  ctx.fillStyle = '#080d16';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0, 200, 255, 0.45)';
  ctx.stroke();

  const ratio = Math.max(0.03, Math.min(1, neededXp > 0 ? currentXp / neededXp : 0));
  const fillW = Math.round((bw - 6) * ratio);
  ctx.save();
  drawChamferRect(ctx, bx + 3, by + 3, fillW, bh - 6, 6, 3, 10, 3);
  const barGrad = ctx.createLinearGradient(bx, by, bx + fillW, by);
  barGrad.addColorStop(0, '#0284c7');
  barGrad.addColorStop(0.5, '#00b4ff');
  barGrad.addColorStop(1, '#67e8f9');
  ctx.shadowColor = '#00d4ff';
  ctx.shadowBlur = 14;
  ctx.fillStyle = barGrad;
  ctx.fill();
  ctx.restore();

  ctx.font = '14px InterBold';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(`${Number(currentXp).toLocaleString('en-US')} / ${Number(neededXp).toLocaleString('en-US')} XP  (${pct}%)`, bx + 16, by + 18);

  drawSlashes(ctx, 845, 224, 3, 14, 26, 8, 12, '#00c8ff', true);

  ctx.font = '12px InterBold';
  ctx.fillStyle = 'rgba(125, 211, 252, 0.6)';
  ctx.fillText(`NERO-HUD // ${truncateText(ctx, guildName.toUpperCase(), 420)}`, 274, 272);

  return canvas.toBuffer('image/png');
}

async function renderLeaderboard({ title, subtitle, entries = [], mode = 'server' }) {
  ensureFonts();
  const rowCount = Math.max(1, Math.min(5, entries.length));
  const w = 980;
  const h = 146 + rowCount * 112;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#06090f');
  bg.addColorStop(0.5, '#0b1220');
  bg.addColorStop(1, '#070b14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.fillStyle = mode === 'global' ? 'rgba(0, 212, 255, 0.16)' : 'rgba(0, 140, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(710, 0); ctx.lineTo(860, 0); ctx.lineTo(580, h); ctx.lineTo(430, h);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  drawTechGrid(ctx, w, h);

  ctx.save();
  ctx.shadowColor = mode === 'global' ? '#00e5ff' : '#00b4ff';
  ctx.shadowBlur = 18;
  drawChamferRect(ctx, 30, 24, w - 60, 78, 18, 18, 28, 10);
  ctx.fillStyle = '#0d1524';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = mode === 'global' ? '#00e5ff' : '#00c8ff';
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(58, 64);
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.font = '29px PoppinsSemiBold';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, 0, 0);
  ctx.restore();

  ctx.font = '14px InterBold';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(truncateText(ctx, subtitle, 620), 58, 88);

  // Mode pill on header
  drawChamferRect(ctx, 680, 44, 140, 36, 8, 6, 14, 6);
  ctx.fillStyle = 'rgba(0, 200, 255, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '15px InterBold';
  ctx.fillStyle = '#e0f2fe';
  ctx.textAlign = 'center';
  ctx.fillText(mode === 'global' ? 'GLOBAL' : 'SERVER', 750, 67);
  ctx.textAlign = 'left';

  drawSlashes(ctx, 845, 48, 3, 12, 28, 8, 12, '#00c8ff', true);

  if (!entries.length) {
    drawCapsule(ctx, 34, 124, w - 68, 92, 40);
    ctx.fillStyle = '#0d1421';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0284c7';
    ctx.stroke();
    ctx.font = '20px PoppinsSemiBold';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('BELUM ADA DATA XP TERCATAT', w / 2, 176);
    ctx.textAlign = 'left';
    return canvas.toBuffer('image/png');
  }

  const maxXp = Math.max(1, entries[0].totalXp || entries[0].xp || 1);
  const rankColors = ['#00e5ff', '#38bdf8', '#0ea5e9', '#0284c7', '#0369a1'];
  const avatars = await Promise.all(entries.map(e => safeLoadAvatar(e.avatar)));

  entries.forEach((row, i) => {
    const rx = 34, ry = 122 + i * 112, rw = w - 68, rh = 96;
    const accent = rankColors[i] || '#0369a1';

    ctx.save();
    if (i === 0) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18;
    }
    drawCapsule(ctx, rx, ry, rw, rh, 42);
    const rGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry);
    rGrad.addColorStop(0, '#0d1421');
    rGrad.addColorStop(1, '#111b2c');
    ctx.fillStyle = rGrad;
    ctx.fill();
    ctx.lineWidth = i === 0 ? 3 : 2;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.restore();

    drawChamferRect(ctx, rx + 18, ry + 26, 62, 44, 10, 6, 12, 6);
    ctx.fillStyle = i === 0 ? 'rgba(0, 229, 255, 0.22)' : 'rgba(56, 189, 248, 0.12)';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '20px PoppinsSemiBold';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(`#${String(i + 1).padStart(2, '0')}`, rx + 49, ry + 55);
    ctx.textAlign = 'left';

    const ax = rx + 122, ay = ry + 48, ar = 31;
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(ax, ay, ar + 4, 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, ar, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatars[i], ax - ar, ay - ar, ar * 2, ar * 2);
    ctx.restore();

    drawChamferRect(ctx, rx + 174, ry + 13, 305, 34, 10, 8, 18, 4);
    ctx.fillStyle = '#162235';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.save();
    ctx.translate(rx + 190, ry + 36);
    ctx.transform(1, 0, -0.16, 1, 0, 0);
    ctx.font = '20px PoppinsSemiBold';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(truncateText(ctx, row.username, 255), 0, 0);
    ctx.restore();

    ctx.font = '15px InterBold';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('LEVEL', rx + 186, ry + 72);
    ctx.fillStyle = accent;
    ctx.fillRect(rx + 240, ry + 58, 2.5, 16);
    ctx.font = '17px PoppinsSemiBold';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(String(row.level), rx + 252, ry + 72);

    ctx.font = '15px InterBold';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('XP', rx + 305, ry + 72);
    ctx.fillStyle = accent;
    ctx.fillRect(rx + 334, ry + 58, 2.5, 16);
    ctx.font = '17px PoppinsSemiBold';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(Number(row.totalXp ?? row.xp ?? 0).toLocaleString('en-US'), rx + 346, ry + 72);

    const bx = rx + 510, by = ry + 38, bw = 270, bh = 18;
    drawChamferRect(ctx, bx, by, bw, bh, 6, 3, 10, 3);
    ctx.fillStyle = '#070b12';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const pct = Math.max(0.06, Math.min(1, (row.totalXp ?? row.xp ?? 0) / maxXp));
    drawChamferRect(ctx, bx + 2, by + 2, Math.round((bw - 4) * pct), bh - 4, 4, 2, 8, 2);
    const barG = ctx.createLinearGradient(bx, by, bx + bw, by);
    barG.addColorStop(0, '#0284c7');
    barG.addColorStop(1, '#00e5ff');
    ctx.fillStyle = barG;
    ctx.fill();

    drawSlashes(ctx, rx + 802, ry + 36, 2, 11, 22, 7, 10, accent, i === 0);
  });

  return canvas.toBuffer('image/png');
}

async function renderLevelUpCard({
  username,
  avatarUrl,
  oldLevel,
  newLevel,
  serverRank,
  globalRank,
  totalXp,
  currentXp,
  neededXp,
  pct,
  guildName = 'SERVER'
}) {
  ensureFonts();
  const w = 920, h = 260;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#060a12');
  bg.addColorStop(0.5, '#0b1424');
  bg.addColorStop(1, '#07101e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.fillStyle = 'rgba(0, 212, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(640, 0); ctx.lineTo(760, 0); ctx.lineTo(620, h); ctx.lineTo(500, h);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  drawTechGrid(ctx, w, h);

  const fx = 20, fy = 18, fw = w - 40, fh = h - 36;
  ctx.save();
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 24;
  drawCapsule(ctx, fx, fy, fw, fh, 46);
  ctx.fillStyle = '#0c1422';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#00e5ff';
  ctx.stroke();
  ctx.restore();

  drawCapsule(ctx, fx + 8, fy + 8, fw - 16, fh - 16, 40);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)';
  ctx.stroke();

  const avatarImg = await safeLoadAvatar(avatarUrl);
  drawHudAvatar(ctx, avatarImg, 132, 130, 66, '#00e5ff');

  // Top header badge: LEVEL UP
  drawChamferRect(ctx, 232, 40, 260, 40, 10, 8, 18, 4);
  ctx.fillStyle = 'rgba(0, 229, 255, 0.18)';
  ctx.fill();
  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  ctx.translate(250, 66);
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.font = '21px PoppinsSemiBold';
  ctx.fillStyle = '#67e8f9';
  ctx.fillText('SYSTEM // LEVEL UP', 0, 0);
  ctx.restore();

  // Level transition badge right
  drawChamferRect(ctx, 640, 40, 215, 44, 10, 6, 16, 6);
  ctx.fillStyle = '#11223a';
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.font = '22px PoppinsSemiBold';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText(`LVL ${oldLevel}  ->  `, 718, 69);
  ctx.fillStyle = '#00e5ff';
  ctx.fillText(`${newLevel}`, 815, 69);
  ctx.textAlign = 'left';

  // Username
  ctx.save();
  ctx.translate(234, 122);
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.font = '32px PoppinsSemiBold';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncateText(ctx, username, 480), 0, 0);
  ctx.restore();

  // Rank & XP line
  ctx.font = '16px InterBold';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('SERVER RANK', 236, 158);
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(352, 144, 2.5, 16);
  ctx.font = '18px PoppinsSemiBold';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`#${serverRank}`, 364, 158);

  ctx.font = '16px InterBold';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('GLOBAL RANK', 450, 158);
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(570, 144, 2.5, 16);
  ctx.font = '18px PoppinsSemiBold';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`#${globalRank}`, 582, 158);

  ctx.font = '16px InterBold';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('TOTAL XP', 666, 158);
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(752, 144, 2.5, 16);
  ctx.font = '18px PoppinsSemiBold';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(Number(totalXp).toLocaleString('en-US'), 764, 158);

  // XP bar
  const bx = 236, by = 182, bw = 530, bh = 24;
  drawChamferRect(ctx, bx, by, bw, bh, 6, 3, 12, 3);
  ctx.fillStyle = '#070c14';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 200, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const ratio = Math.max(0.04, Math.min(1, neededXp > 0 ? currentXp / neededXp : 0));
  drawChamferRect(ctx, bx + 3, by + 3, Math.round((bw - 6) * ratio), bh - 6, 4, 2, 9, 2);
  const barG = ctx.createLinearGradient(bx, by, bx + bw, by);
  barG.addColorStop(0, '#0284c7');
  barG.addColorStop(1, '#00e5ff');
  ctx.fillStyle = barG;
  ctx.fill();

  ctx.font = '13px InterBold';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(`${Number(currentXp).toLocaleString('en-US')} / ${Number(neededXp).toLocaleString('en-US')} XP (${pct}%)  •  ${truncateText(ctx, guildName.toUpperCase(), 180)}`, bx + 12, by + 17);

  drawSlashes(ctx, 785, 181, 3, 13, 25, 7, 11, '#00e5ff', true);

  return canvas.toBuffer('image/png');
}

module.exports = {
  renderRankCard,
  renderLeaderboard,
  renderLevelUpCard,
  drawChamferRect,
  drawCapsule,
  drawTechGrid,
  drawSlashes,
  drawHudAvatar,
  safeLoadAvatar,
  truncateText,
  ensureFonts
};
