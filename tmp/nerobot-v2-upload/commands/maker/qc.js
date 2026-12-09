const { AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage } = require('canvas');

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

const colors = {
  pink: '#f68ac9', blue: '#6cace4', red: '#f44336', green: '#4caf50',
  yellow: '#ffeb3b', purple: '#9c27b0', darkblue: '#0d47a1', lightblue: '#03a9f4',
  ash: '#9e9e9e', orange: '#ff9800', black: '#000000', white: '#ffffff',
  teal: '#008080', lightpink: '#FFC0CB', chocolate: '#A52A2A', salmon: '#FFA07A',
  magenta: '#FF00FF', tan: '#D2B48C', wheat: '#F5DEB3', deeppink: '#FF1493',
  fire: '#B22222', skyblue: '#00BFFF', brightskyblue: '#1E90FF', hotpink: '#FF69B4',
  lightskyblue: '#87CEEB', seagreen: '#20B2AA', darkred: '#8B0000', orangered: '#FF4500',
  cyan: '#48D1CC', violet: '#BA55D3', mossgreen: '#00FF7F', darkgreen: '#008000',
  navyblue: '#191970', darkorange: '#FF8C00', darkpurple: '#9400D3', fuchsia: '#FF00FF',
  darkmagenta: '#8B008B', darkgray: '#2F4F4F', peachpuff: '#FFDAB9', darkishgreen: '#BDB76B',
  darkishred: '#DC143C', goldenrod: '#DAA520', darkishgray: '#696969', darkishpurple: '#483D8B',
  gold: '#FFD700', silver: '#C0C0C0'
};

function getBrightness(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function wrapText(context, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let testLine = '';
  let lineArray = [];

  for (let n = 0; n < words.length; n++) {
    testLine = line + words[n] + ' ';
    const metrics = context.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      lineArray.push({ text: line, x: x, y: y });
      line = words[n] + ' ';
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  lineArray.push({ text: line, x: x, y: y });
  return { lines: lineArray, height: y };
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

module.exports = {
  name: 'qc',
  aliases: ['qcstick', 'quote'],
  description: toSmallCaps('Membuat quote teks ala chat bubble'),
  category: 'maker',
  args: true,
  async execute(ctx) {
    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    let args = ctx.args || [];
    let messageText = '';
    let bubbleColor = '#2b2d31';

    if (args.length > 0) {
      let colorKey = args[0].toLowerCase();
      if (colors[colorKey]) {
        bubbleColor = colors[colorKey];
        messageText = args.slice(1).join(' ');
      } else {
        messageText = args.join(' ');
      }
    }

    if (ctx.source === 'message' && ctx.message.reference) {
      try {
        const refMsg = await ctx.message.channel.messages.fetch(ctx.message.reference.messageId);
        if (refMsg && refMsg.content) {
          messageText = refMsg.content;

        }
      } catch (e) {

      }
    }

    if (!messageText || messageText.trim() === '') {
      const errMs = toSmallCaps('Contoh: !qc white halo (atau reply pesan)');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMs) : ctx.reply(errMs);
    }

    messageText = toSmallCaps(messageText);

    if (messageText.length > 150) {
      const errMs = toSmallCaps('Maksimal 150 karakter!');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMs) : ctx.reply(errMs);
    }

    try {
      const avatarUrl = ctx.author.displayAvatarURL({ extension: 'png', size: 256, forceStatic: true });
      const avatarImg = await loadImage(avatarUrl);

      const canvas = createCanvas(800, 400);
      const context = canvas.getContext('2d');

      const pad = 30;
      const avatarSize = 100;
      const gap = 20;
      const maxTextWidth = 800 - (pad * 2) - avatarSize - gap - 40;

      context.font = '30px sans-serif';
      const wrapped = wrapText(context, messageText, 0, 0, maxTextWidth, 40);
      const textHeight = (wrapped.lines.length * 40);

      const nameHeight = 35;
      const bubbleHeight = textHeight + nameHeight + 20;
      const finalHeight = Math.max(bubbleHeight + pad * 2, avatarSize + pad * 2);

      canvas.height = finalHeight;
      context.font = '30px sans-serif';

      context.save();
      context.beginPath();
      context.arc(pad + avatarSize / 2, pad + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2, true);
      context.closePath();
      context.clip();
      context.drawImage(avatarImg, pad, pad, avatarSize, avatarSize);
      context.restore();

      const bubbleX = pad + avatarSize + gap;
      const bubbleY = pad;

      let maxLineWidth = context.measureText(toSmallCaps(ctx.author.username)).width;
      wrapped.lines.forEach(l => {
         const w = context.measureText(l.text).width;
         if (w > maxLineWidth) maxLineWidth = w;
      });
      const actualBubbleWidth = maxLineWidth + 40;

      context.fillStyle = bubbleColor;
      roundRect(context, bubbleX, bubbleY, actualBubbleWidth, bubbleHeight, 15);
      context.fill();

      context.beginPath();
      context.moveTo(bubbleX, bubbleY + 20);
      context.lineTo(bubbleX - 15, bubbleY + 30);
      context.lineTo(bubbleX, bubbleY + 40);
      context.fill();

      const isBright = getBrightness(bubbleColor) > 128;
      const textColor = isBright ? '#000000' : '#ffffff';
      const nameColor = isBright ? '#333333' : '#aaaaaa';

      context.fillStyle = nameColor;
      context.font = 'bold 26px sans-serif';
      context.fillText(toSmallCaps(ctx.author.username), bubbleX + 20, bubbleY + 35);

      context.fillStyle = textColor;
      context.font = '30px sans-serif';
      const newWrapped = wrapText(context, messageText, bubbleX + 20, bubbleY + 35 + 35, maxTextWidth, 40);
      newWrapped.lines.forEach(l => {
         context.fillText(l.text, l.x, l.y);
      });

      const buffer = canvas.toBuffer('image/png');
      const attachment = new AttachmentBuilder(buffer, { name: 'quote.png' });

      if (ctx.source === 'interaction') {
        return await ctx.interaction.editReply({ files: [attachment] });
      } else {
        return await ctx.reply({ files: [attachment] });
      }

    } catch (err) {
      console.error('[NERO] Error QC:', err);
      const errMsg = toSmallCaps('Gagal membuat quote canvas.');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMsg) : ctx.reply(errMsg);
    }
  }
};
