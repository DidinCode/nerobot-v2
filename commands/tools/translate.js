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
  name: 'translate',
  aliases: ['tr', 'terjemah'],
  description: toSmallCaps('terjemahkan teks ke bahasa lain'),
  category: 'tools',
  emoji: '🌐',
  async execute(ctx) {
    let args = ctx.args;
    if (args.length === 0) return ctx.reply(toSmallCaps('⚠️ teks tidak boleh kosong! contoh: !tr en halo semua'));

    let targetLang = 'id';
    let text = args.join(' ');

    if (args[0].length >= 2 && args[0].length <= 3 && args.length > 1) {
      targetLang = args[0].toLowerCase();
      text = args.slice(1).join(' ');
    }

    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
      const res = await axios.get(url);

      const translatedText = res.data[0].map(item => item[0]).join('');
      const sourceLang = res.data[2];

      const payload = {
        content: `🌐 **${toSmallCaps('google translate')}**\n\n**${toSmallCaps('dari')} (${sourceLang}):** ${text}\n**${toSmallCaps('ke')} (${targetLang}):** ${translatedText}`,
      };

      if (ctx.source === 'interaction') {
        await ctx.interaction.editReply(payload);
      } else {
        await ctx.reply(payload);
      }
    } catch (err) {
      console.error('[NERO] Translate Error:', err);
      const errMsg = toSmallCaps('❌ gagal menerjemahkan teks. pastikan kode bahasa benar.');
      if (ctx.source === 'interaction') await ctx.interaction.editReply(errMsg);
      else await ctx.reply(errMsg);
    }
  }
};
