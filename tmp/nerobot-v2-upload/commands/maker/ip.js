const { AttachmentBuilder } = require('discord.js');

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
  name: 'ip',
  description: toSmallCaps('membuat quote iphone'),
  category: 'maker',
  args: true,
  async execute(ctx) {
    if (!ctx.args || ctx.args.length === 0) {
      const errMsg = toSmallCaps('harap masukkan teksnya! contoh: !ip halo semua');
      return ctx.source === 'interaction' ? ctx.interaction.reply(errMsg) : ctx.reply(errMsg);
    }

    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    const text = ctx.args.join(' ');

    const finalUrl = `https://api.fuku.eu.cc/api/iqc?api=fukuxyz_403cdb&text=${encodeURIComponent(text)}`;

    try {
      const response = await fetch(finalUrl);
      if (!response.ok) throw new Error('API Error');
      const data = await response.json();

      if (!data.status || !data.result || !data.result.image) {
        throw new Error('Invalid JSON response');
      }

      const attachment = new AttachmentBuilder(data.result.image, { name: 'iphone-quote.png' });

      const payload = {
        content: toSmallCaps(`berikut adalah quote iphone kamu`),
        files: [attachment]
      };

      if (ctx.source === 'interaction') {
        return await ctx.interaction.editReply(payload);
      } else {
        return await ctx.reply(payload);
      }

    } catch (err) {
      console.error('[NERO] Error fetch iphone quote:', err);
      const errMsg = toSmallCaps('gagal membuat gambar. coba lagi nanti.');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMsg) : ctx.reply(errMsg);
    }
  }
};
