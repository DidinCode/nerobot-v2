const { AttachmentBuilder } = require('discord.js');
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

module.exports = {
  name: 'tolol',
  aliases: ['sertifikattolol'],
  description: toSmallCaps('bikin sertifikat tolol'),
  category: 'maker',
  args: true,
  async execute(ctx) {
    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    const text = ctx.args && ctx.args.length > 0 ? ctx.args.join(' ') : 'tanpa nama';

    const apiUrl = config.canvas?.tolol || 'https://api.siputzx.my.id/api/canvas/sertifikat-tolol';
    const finalUrl = `${apiUrl}?text=${encodeURIComponent(text)}`;

    try {
      const response = await fetch(finalUrl);
      if (!response.ok) throw new Error('API Error');
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const attachment = new AttachmentBuilder(buffer, { name: 'sertifikat-tolol.png' });

      const payload = {
        content: toSmallCaps(`berikut adalah sertifikat tolol untuk ${text}`),
        files: [attachment]
      };

      if (ctx.source === 'interaction') {
        return await ctx.interaction.editReply(payload);
      } else {
        return await ctx.reply(payload);
      }

    } catch (err) {
      console.error('[NERO] Error fetch sertifikat tolol:', err);
      const errMsg = toSmallCaps('gagal membuat sertifikat. coba lagi nanti.');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMsg) : ctx.reply(errMsg);
    }
  }
};
