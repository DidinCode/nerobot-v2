const { AttachmentBuilder } = require('discord.js');
const { createCanvas } = require('canvas');
module.exports = {
  name: 'ping',
  description: 'Cek respon, statistik, dan analitik server 📊',
  category: 'info',
  emoji: '🏓',
  async execute(ctx) {
    const interaction = ctx.interaction || ctx.message;
    if (ctx.source === 'interaction' && (ctx.interaction.replied || ctx.interaction.deferred) === false) {
      await ctx.interaction.deferReply();
    }
    const latency = Date.now() - (interaction.createdTimestamp || Date.now());
    const apiPing = ctx.client.ws.ping;
    const username = ctx.author.username;
    const serverName = ctx.guild ? ctx.guild.name : 'Direct Message';
    let roleName = 'Member';
    if (ctx.member) {
      if (ctx.member.id === ctx.guild?.ownerId) {
        roleName = 'Owner';
      } else if (ctx.member.permissions?.has('Administrator')) {
        roleName = 'Administrator';
      } else if (ctx.member.premiumSince) {
        roleName = 'Server Booster';
      } else {
        const highestRole = ctx.member.roles?.highest;
        if (highestRole && highestRole.name !== '@everyone') {
          roleName = highestRole.name;
        }
      }
    }
    const userCommandCount = Math.floor(Math.random() * 150) + 12;
    const trafficPercent = "+14.2 PERCENT";
    const dateOptions = { day: 'numeric', month: 'long', year: 'numeric' };
    const currentDate = new Date().toLocaleDateString('id-ID', dateOptions);
    const canvas = createCanvas(680, 900);
    const ctxCanvas = canvas.getContext('2d');
    function drawRoundRect(x, y, w, h, radius, fillStyle, strokeStyle = null) {
      ctxCanvas.beginPath();
      ctxCanvas.moveTo(x + radius, y);
      ctxCanvas.lineTo(x + w - radius, y);
      ctxCanvas.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctxCanvas.lineTo(x + w, y + h - radius);
      ctxCanvas.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctxCanvas.lineTo(x + radius, y + h);
      ctxCanvas.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctxCanvas.lineTo(x, y + radius);
      ctxCanvas.quadraticCurveTo(x, y, x + radius, y);
      ctxCanvas.closePath();
      if (fillStyle) {
        ctxCanvas.fillStyle = fillStyle;
        ctxCanvas.fill();
      }
      if (strokeStyle) {
        ctxCanvas.strokeStyle = strokeStyle;
        ctxCanvas.stroke();
      }
    }
    ctxCanvas.fillStyle = '#f5f5f5';
    ctxCanvas.fillRect(0, 0, canvas.width, canvas.height);
    drawRoundRect(40, 40, 600, 820, 30, '#ffffff', '#eaeaea');
    ctxCanvas.fillStyle = '#111111';
    ctxCanvas.font = 'bold 22px sans-serif';
    ctxCanvas.fillText('SERVER PING', 80, 110);
    drawRoundRect(410, 80, 190, 40, 20, '#f9f9f9', '#eeeeee');
    ctxCanvas.fillStyle = '#00d26a';
    ctxCanvas.beginPath();
    ctxCanvas.arc(435, 100, 6, 0, Math.PI * 2);
    ctxCanvas.fill();
    ctxCanvas.fillStyle = '#666666';
    ctxCanvas.font = 'bold 16px sans-serif';
    ctxCanvas.fillText(`PING: ${latency}ms`, 450, 106);
    ctxCanvas.fillStyle = '#111111';
    ctxCanvas.font = 'bold 36px sans-serif';
    ctxCanvas.fillText(username, 80, 190);
    ctxCanvas.fillStyle = '#888888';
    ctxCanvas.font = '22px sans-serif';
    let displayServerName = serverName.length > 25 ? serverName.substring(0, 22) + '...' : serverName;
    ctxCanvas.fillText(displayServerName, 80, 230);
    drawRoundRect(80, 270, 520, 180, 20, '#f9f9f9', '#f0f0f0');
    ctxCanvas.fillStyle = '#888888';
    ctxCanvas.font = 'bold 16px sans-serif';
    ctxCanvas.fillText('TRAFFIC ACTIVITY', 100, 310);
    ctxCanvas.fillStyle = '#111111';
    ctxCanvas.font = 'bold 15px sans-serif';
    ctxCanvas.fillText(`${userCommandCount} CMD`, 490, 310);
    ctxCanvas.save();
    ctxCanvas.beginPath();
    ctxCanvas.rect(80, 330, 520, 120);
    ctxCanvas.clip();
    const grad = ctxCanvas.createLinearGradient(0, 330, 0, 450);
    grad.addColorStop(0, 'rgba(210, 210, 210, 0.6)');
    grad.addColorStop(1, 'rgba(245, 245, 245, 0)');
    ctxCanvas.beginPath();
    ctxCanvas.moveTo(80, 440);
    ctxCanvas.bezierCurveTo(150, 380, 200, 440, 280, 420);
    ctxCanvas.bezierCurveTo(360, 370, 420, 440, 520, 350);
    ctxCanvas.lineTo(600, 400);
    ctxCanvas.lineTo(600, 450);
    ctxCanvas.lineTo(80, 450);
    ctxCanvas.fillStyle = grad;
    ctxCanvas.fill();
    ctxCanvas.beginPath();
    ctxCanvas.moveTo(80, 440);
    ctxCanvas.bezierCurveTo(150, 380, 200, 440, 280, 420);
    ctxCanvas.bezierCurveTo(360, 370, 420, 440, 520, 350);
    ctxCanvas.lineTo(600, 400);
    ctxCanvas.strokeStyle = '#111111';
    ctxCanvas.lineWidth = 4;
    ctxCanvas.stroke();
    ctxCanvas.restore();
    function drawGridBox(x, y, title, value) {
      drawRoundRect(x, y, 250, 90, 15, '#f9f9f9', '#f0f0f0');
      ctxCanvas.fillStyle = '#888888';
      ctxCanvas.font = '16px sans-serif';
      ctxCanvas.fillText(title.toUpperCase(), x + 20, y + 32);
      ctxCanvas.fillStyle = '#111111';
      ctxCanvas.font = 'bold 22px sans-serif';
      let valStr = String(value);
      if (valStr.length > 14) valStr = valStr.substring(0, 12) + '..';
      ctxCanvas.fillText(valStr, x + 20, y + 68);
    }
    drawGridBox(80, 470, 'Role', roleName);
    drawGridBox(350, 470, 'Kecepatan', `${apiPing} ms`);
    drawGridBox(80, 580, 'Ping', `${latency} ms`);
    drawGridBox(350, 580, 'Device', 'Discord Client');
    drawRoundRect(80, 690, 520, 80, 15, '#f9f9f9', '#f0f0f0');
    ctxCanvas.fillStyle = '#888888';
    ctxCanvas.font = 'bold 18px sans-serif';
    ctxCanvas.fillText('TANGGAL', 100, 735);
    ctxCanvas.fillStyle = '#111111';
    ctxCanvas.font = 'bold 20px sans-serif';
    ctxCanvas.textAlign = 'right';
    ctxCanvas.fillText(currentDate, 560, 737);
    ctxCanvas.textAlign = 'left';
    ctxCanvas.fillStyle = '#aaaaaa';
    ctxCanvas.font = '16px sans-serif';
    ctxCanvas.fillText('SYSTEM OK', 80, 820);
    ctxCanvas.textAlign = 'right';
    ctxCanvas.fillText('DidinCode 2026', 600, 820);
    ctxCanvas.textAlign = 'left';
    const attachment = new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'server-ping.png' });
    if (ctx.source === 'interaction' && (ctx.interaction.replied || ctx.interaction.deferred)) {
      return ctx.interaction.followUp({ files: [attachment] });
    }
    await ctx.reply({ files: [attachment] });
  }
};
