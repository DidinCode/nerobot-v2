const axios = require('axios');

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
  name: 'shorturl',
  aliases: ['tinyurl', 'shortlink'],
  description: toSmallCaps('memperpendek link menggunakan tinyurl'),
  category: 'tools',
  emoji: '🔗',
  async execute(ctx) {
    let link = ctx.args[0];
    if (!link) return ctx.reply(toSmallCaps('⚠️ link tidak boleh kosong! contoh: !shorturl https://google.com/sebuah-link-panjang'));
    if (!link.startsWith('http')) link = 'https://' + link;

    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    try {
      const res = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(link)}`);
      const shortUrl = res.data;

      const payload = {
        content: toSmallCaps(`🔗 **link berhasil diperpendek!**\n\n**asli:** ${link}\n**hasil:** `) + shortUrl,
      };

      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(payload);
      } else {
        await ctx.reply(payload);
      }
    } catch (err) {
      console.error('[NERO] Shorturl Error:', err);
      const errMsg = toSmallCaps('❌ gagal memperpendek link. pastikan link valid.');
      if (ctx.source === 'interaction') await ctx.interaction.editReply(errMsg);
      else await ctx.reply(errMsg);
    }
  }
};
