const { AttachmentBuilder } = require('discord.js');
const { createCanvas } = require('canvas');
const config = require('../../config');

function toSmallCaps(text) {
  const chars = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ', 'j': 'ᴊ',
    'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ', 's': 's', 't': 'ᴛ',
    'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ꜰ', 'G': 'ɢ', 'H': 'ʜ', 'I': 'ɪ', 'J': 'ᴊ',
    'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ', 'Q': 'ǫ', 'R': 'ʀ', 'S': 's', 'T': 'ᴛ',
    'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x', 'Y': 'ʏ', 'Z': 'ᴢ'
  };
  return text.split('').map(c => chars[c] || c).join('');
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = ctx.measureText(currentLine + ' ' + word).width;
    if (width < maxWidth) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
}

module.exports = {
  name: 'brat',
  description: toSmallCaps('Buat gambar gaya brat album cover'),
  usage: 'brat <teks>',
  category: 'maker',
  emoji: '🟩',
  async execute(ctx) {
    const text = ctx.args.join(' ');

    if (!text) {
      return ctx.reply(toSmallCaps('Tolong masukkan teksnya!\nContoh: !brat halo semua'));
    }

    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    const bratConfig = config.brat || {};
    const bgColor = bratConfig.backgroundColor || '#ffffff';
    const textColor = bratConfig.textColor || '#000000';

    const canvas = createCanvas(500, 500);
    const canvasCtx = canvas.getContext('2d');

    canvasCtx.fillStyle = bgColor;
    canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

    const bratText = text.toLowerCase();

    canvasCtx.shadowColor = textColor;
    canvasCtx.shadowBlur = 2;
    canvasCtx.fillStyle = textColor;

    let fontSize = 100;
    canvasCtx.font = `${fontSize}px Arial`;

    let lines = wrapText(canvasCtx, bratText, 400);

    while (lines.length * fontSize > 400 && fontSize > 20) {
      fontSize -= 5;
      canvasCtx.font = `${fontSize}px Arial`;
      lines = wrapText(canvasCtx, bratText, 400);
    }

    canvasCtx.textAlign = 'center';
    canvasCtx.textBaseline = 'middle';

    const totalHeight = lines.length * fontSize;
    let startY = (canvas.height - totalHeight) / 2 + (fontSize / 2);

    for (const line of lines) {
      canvasCtx.fillText(line, canvas.width / 2, startY);
      startY += fontSize;
    }

    const buffer = canvas.toBuffer('image/png');
    const attachment = new AttachmentBuilder(buffer, { name: 'brat.png' });

    if (ctx.source === 'interaction') {
      await ctx.interaction.editReply({ files: [attachment] });
    } else {
      await ctx.reply({ files: [attachment] });
    }
  }
};
