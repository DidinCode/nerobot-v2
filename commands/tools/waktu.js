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
  name: 'waktu',
  aliases: ['time', 'date', 'jam'],
  description: toSmallCaps('menampilkan informasi waktu saat ini'),
  category: 'tools',
  emoji: '⏰',
  async execute(ctx) {
    const formatWaktu = (timezone, name) => {
      const options = { timeZone: timezone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' };
      const dateStr = new Date().toLocaleString('id-ID', options);
      return `**${name}:** ${dateStr}`;
    };

    const wib = formatWaktu('Asia/Jakarta', 'WIB (Jakarta)');
    const wita = formatWaktu('Asia/Makassar', 'WITA (Makassar)');
    const wit = formatWaktu('Asia/Jayapura', 'WIT (Jayapura)');
    const utc = formatWaktu('UTC', 'UTC / GMT');

    const payload = {
      content: toSmallCaps(`⏰ **waktu saat ini**\n\n`) + `${wib}\n${wita}\n${wit}\n${utc}`
    };

    if (ctx.source === 'interaction') {
      await ctx.interaction.reply(payload);
    } else {
      await ctx.reply(payload);
    }
  }
};
