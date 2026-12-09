const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const {
  drawChamferRect,
  drawCapsule,
  drawTechGrid,
  drawSlashes,
  drawHudAvatar,
  safeLoadAvatar,
  truncateText,
  ensureFonts
} = require('./levelCanvas');

const FISHING_ART = path.join(__dirname, '../assets/rpg/fishing_anime.jpg');
const HUNTING_ART = path.join(__dirname, '../assets/rpg/hunting_anime.jpg');

async function renderRpgActionCard({
  mode = 'fishing',
  username,
  avatarUrl,
  item,
  qty,
  bonusCoins,
  xpGained,
  totalCoins,
  rarityColor = '#00c8ff'
}) {
  ensureFonts();
  const w = 960, h = 420;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#060911';
  ctx.fillRect(0, 0, w, h);

  // Draw anime illustration background
  try {
    const art = await loadImage(mode === 'hunting' ? HUNTING_ART : FISHING_ART);
    ctx.save();
    drawChamferRect(ctx, 18, 18, w - 36, h - 36, 26, 26, 26, 26);
    ctx.clip();
    ctx.drawImage(art, 18, 18, w - 36, h - 36);

    // Dark HUD gradient overlay for readable stats on right & bottom
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(5, 9, 17, 0.35)');
    grad.addColorStop(0.45, 'rgba(6, 11, 20, 0.72)');
    grad.addColorStop(1, 'rgba(5, 9, 17, 0.94)');
    ctx.fillStyle = grad;
    ctx.fillRect(18, 18, w - 36, h - 36);

    const botGrad = ctx.createLinearGradient(0, 220, 0, h);
    botGrad.addColorStop(0, 'rgba(5, 9, 17, 0)');
    botGrad.addColorStop(1, 'rgba(5, 9, 17, 0.88)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(18, 220, w - 36, h - 220);
    ctx.restore();
  } catch {}

  drawTechGrid(ctx, w, h);

  // Outer glowing cyber frame
  ctx.save();
  ctx.shadowColor = '#00c8ff';
  ctx.shadowBlur = 20;
  drawChamferRect(ctx, 18, 18, w - 36, h - 36, 26, 26, 26, 26);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#00c8ff';
  ctx.stroke();
  ctx.restore();

  // Top-left header tag
  drawChamferRect(ctx, 40, 38, 300, 42, 10, 6, 18, 4);
  ctx.fillStyle = 'rgba(7, 13, 24, 0.86)';
  ctx.fill();
  ctx.strokeStyle = '#00c8ff';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.save();
  ctx.translate(58, 65);
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.font = '20px PoppinsSemiBold';
  ctx.fillStyle = '#67e8f9';
  ctx.fillText(mode === 'hunting' ? 'RPG // BERBURU' : 'RPG // MANCING', 0, 0);
  ctx.restore();

  // Bottom-left user HUD capsule
  const avatarImg = await safeLoadAvatar(avatarUrl);
  drawHudAvatar(ctx, avatarImg, 96, 338, 36, '#00c8ff');

  drawChamferRect(ctx, 152, 310, 260, 56, 10, 8, 20, 4);
  ctx.fillStyle = 'rgba(7, 13, 24, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  ctx.translate(170, 336);
  ctx.transform(1, 0, -0.15, 1, 0, 0);
  ctx.font = '20px PoppinsSemiBold';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncateText(ctx, username, 210), 0, 0);
  ctx.restore();

  ctx.font = '13px InterBold';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`SALDO: ${Number(totalCoins).toLocaleString('en-US')} COINS`, 170, 356);

  // Right-side Catch/Loot Result Panel
  const px = 445, py = 36, pw = 475, ph = 348;
  ctx.save();
  drawChamferRect(ctx, px, py, pw, ph, 20, 12, 28, 12);
  ctx.fillStyle = 'rgba(8, 14, 26, 0.86)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = rarityColor;
  ctx.stroke();
  ctx.restore();

  // Rarity pill
  drawChamferRect(ctx, px + 24, py + 22, 150, 34, 8, 6, 14, 4);
  ctx.fillStyle = 'rgba(0, 200, 255, 0.14)';
  ctx.fill();
  ctx.strokeStyle = rarityColor;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = '15px InterBold';
  ctx.fillStyle = rarityColor;
  ctx.textAlign = 'center';
  ctx.fillText(item.rarity, px + 99, py + 44);
  ctx.textAlign = 'left';

  drawSlashes(ctx, px + 382, py + 26, 3, 11, 24, 7, 10, rarityColor, true);

  // Result Title
  ctx.font = '15px InterBold';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(mode === 'hunting' ? 'HASIL BURUAN DIDAPATKAN' : 'TANGKAPAN DIDAPATKAN', px + 24, py + 84);

  ctx.save();
  ctx.translate(px + 24, py + 122);
  ctx.transform(1, 0, -0.14, 1, 0, 0);
  ctx.font = '30px PoppinsSemiBold';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncateText(ctx, item.name, 420), 0, 0);
  ctx.restore();

  const drawRow = (y, label, val, valColor = '#f8fafc') => {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 24, y + 14);
    ctx.lineTo(px + pw - 24, y + 14);
    ctx.stroke();

    ctx.font = '16px InterBold';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(label, px + 26, y);

    ctx.fillStyle = rarityColor;
    ctx.fillRect(px + 195, y - 14, 3, 18);

    ctx.font = '19px PoppinsSemiBold';
    ctx.fillStyle = valColor;
    ctx.fillText(val, px + 214, y);
  };

  drawRow(py + 178, 'HARGA JUAL', `${item.price.toLocaleString('en-US')} COINS`, '#67e8f9');
  drawRow(py + 220, 'BONUS KOIN', `+${bonusCoins} COINS`, '#38bdf8');
  drawRow(py + 262, 'XP DIDAPAT', `+${xpGained} XP`, '#00f5d4');
  drawRow(py + 304, 'TOTAL DI TAS', `${qty}x`, '#ffffff');

  return canvas.toBuffer('image/png');
}

async function renderSlotCard({
  username,
  avatarUrl,
  reels,
  bet,
  multiplier,
  payout,
  net,
  outcome,
  coins
}) {
  ensureFonts();
  const w = 920, h = 380;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#06090f');
  bg.addColorStop(0.5, '#0b1322');
  bg.addColorStop(1, '#070c16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawTechGrid(ctx, w, h);

  const isWin = payout > 0;
  const accent = outcome === 'JACKPOT' ? '#00f5d4' : (isWin ? '#00c8ff' : '#38bdf8');

  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 22;
  drawCapsule(ctx, 22, 20, w - 44, h - 40, 42);
  ctx.fillStyle = '#0c1320';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.restore();

  drawCapsule(ctx, 30, 28, w - 60, h - 56, 36);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
  ctx.stroke();

  // Header
  drawChamferRect(ctx, 54, 46, 310, 42, 10, 8, 18, 4);
  ctx.fillStyle = '#132033';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  ctx.translate(72, 74);
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.font = '21px PoppinsSemiBold';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('NERO CYBER SLOT', 0, 0);
  ctx.restore();

  // Outcome pill right
  drawChamferRect(ctx, 645, 46, 220, 42, 10, 6, 16, 6);
  ctx.fillStyle = isWin ? 'rgba(0, 229, 255, 0.20)' : 'rgba(148, 163, 184, 0.12)';
  ctx.fill();
  ctx.strokeStyle = isWin ? accent : '#64748b';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = '19px PoppinsSemiBold';
  ctx.fillStyle = isWin ? '#67e8f9' : '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText(outcome === 'LOSE' ? 'TRY AGAIN' : `${outcome} (${multiplier}x)`, 755, 73);
  ctx.textAlign = 'left';

  // 3 Slot Reel Boxes
  const boxW = 240, boxH = 132, gap = 26;
  const startX = (w - (boxW * 3 + gap * 2)) / 2;
  const boxY = 112;

  reels.forEach((sym, idx) => {
    const bx = startX + idx * (boxW + gap);
    ctx.save();
    ctx.shadowColor = sym.code === '777' ? '#00f5d4' : '#00b4ff';
    ctx.shadowBlur = isWin ? 16 : 6;
    drawChamferRect(ctx, bx, boxY, boxW, boxH, 16, 16, 22, 16);
    const rGrad = ctx.createLinearGradient(bx, boxY, bx, boxY + boxH);
    rGrad.addColorStop(0, '#09101c');
    rGrad.addColorStop(0.5, '#132036');
    rGrad.addColorStop(1, '#09101c');
    ctx.fillStyle = rGrad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isWin ? accent : '#0284c7';
    ctx.stroke();
    ctx.restore();

    ctx.font = sym.code === '777' ? '52px PoppinsSemiBold' : '38px PoppinsSemiBold';
    ctx.fillStyle = sym.code === '777' ? '#00f5d4' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(sym.label, bx + boxW / 2, boxY + 84);
    ctx.textAlign = 'left';
  });

  // Footer user + payout stats
  const avatarImg = await safeLoadAvatar(avatarUrl);
  drawHudAvatar(ctx, avatarImg, 96, 304, 28, accent);

  ctx.save();
  ctx.translate(144, 300);
  ctx.transform(1, 0, -0.15, 1, 0, 0);
  ctx.font = '20px PoppinsSemiBold';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(truncateText(ctx, username, 180), 0, 0);
  ctx.restore();

  ctx.font = '14px InterBold';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`BET: ${bet.toLocaleString('en-US')}`, 144, 324);

  // Payout & Balance right
  ctx.font = '16px InterBold';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(isWin ? 'MENANG' : 'KALAH', 420, 304);
  ctx.fillStyle = accent;
  ctx.fillRect(504, 290, 3, 18);
  ctx.font = '20px PoppinsSemiBold';
  ctx.fillStyle = isWin ? '#00f5d4' : '#f87171';
  ctx.fillText(isWin ? `+${payout.toLocaleString('en-US')} COINS` : `-${bet.toLocaleString('en-US')} COINS`, 520, 305);

  ctx.font = '16px InterBold';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('SALDO', 420, 332);
  ctx.fillStyle = accent;
  ctx.fillRect(504, 318, 3, 18);
  ctx.font = '19px PoppinsSemiBold';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`${coins.toLocaleString('en-US')} COINS`, 520, 333);

  drawSlashes(ctx, 795, 294, 3, 12, 28, 7, 10, accent, isWin);

  return canvas.toBuffer('image/png');
}

module.exports = {
  renderRpgActionCard,
  renderSlotCard
};
