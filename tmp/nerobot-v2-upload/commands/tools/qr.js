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
  name: 'qr',
  aliases: ['qrcode', 'buatqr'],
  description: toSmallCaps('membuat qr code dari teks atau link'),
  category: 'tools',
  emoji: '🔲',
  async execute(ctx) {
    let text = ctx.args.join(' ');
    if (!text) return ctx.reply(toSmallCaps('⚠️ teks atau link tidak boleh kosong! contoh: !qr https://google.com'));

    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    try {
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(text)}`;
      const attachment = new AttachmentBuilder(url, { name: 'qrcode.png' });

      const payload = {
        content: toSmallCaps(`✅ ini dia qr code untuk: ${text}`),
        files: [attachment]
      };

      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(payload);
      } else {
        await ctx.reply(payload);
      }
    } catch (err) {
      console.error('[NERO] QR Error:', err);
      const errMsg = toSmallCaps('❌ gagal membuat qr code. coba lagi nanti.');
      if (ctx.source === 'interaction') await ctx.interaction.editReply(errMsg);
      else await ctx.reply(errMsg);
    }
  }
};
