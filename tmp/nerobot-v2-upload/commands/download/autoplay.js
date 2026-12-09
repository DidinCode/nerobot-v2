const { getVoiceConnection } = require('@discordjs/voice');

function toSmallCaps(str) {
  if (!str) return '';
  const map = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ',
    'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ',
    's': 's', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ꜰ', 'G': 'ɢ', 'H': 'ʜ', 'I': 'ɪ',
    'J': 'ᴊ', 'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ', 'Q': 'ǫ', 'R': 'ʀ',
    'S': 's', 'T': 'ᴛ', 'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x', 'Y': 'ʏ', 'Z': 'ᴢ'
  };
  return str.split('').map(c => map[c] || c).join('');
}

module.exports = {
  name: 'autoplay',
  aliases: ['ap'],
  description: 'Mengaktifkan atau menonaktifkan fitur Auto Play lagu serupa',
  category: 'download',
  async execute(ctx) {
    const connection = getVoiceConnection(ctx.guild.id);

    if (!connection) {
      return ctx.reply('❌ | ' + toSmallCaps('Bot sedang tidak berada di dalam voice channel.'));
    }

    if (!ctx.client.autoplayMap) {
      ctx.client.autoplayMap = new Map();
    }

    const currentState = ctx.client.autoplayMap.get(ctx.guild.id) || false;
    const newState = !currentState;
    ctx.client.autoplayMap.set(ctx.guild.id, newState);

    if (newState) {
      return ctx.reply('✅ | ' + toSmallCaps('Fitur Auto Play telah **Diaktifkan**. Bot akan mencari lagu serupa saat lagu habis.'));
    } else {
      return ctx.reply('❌ | ' + toSmallCaps('Fitur Auto Play telah **Dinonaktifkan**.'));
    }
  }
};
