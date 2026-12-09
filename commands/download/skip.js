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
  name: 'skip',
  aliases: ['s'],
  description: 'Melewati lagu yang sedang diputar (hanya untuk orang yang meminta lagu tersebut)',
  category: 'download',
  async execute(ctx) {
    const connection = getVoiceConnection(ctx.guild.id);

    if (!connection) {
      return ctx.reply('❌ | ' + toSmallCaps('Bot sedang tidak memutar lagu.'));
    }

    if (!ctx.client.musicQueues) {
      return ctx.reply('❌ | ' + toSmallCaps('Tidak ada antrean lagu.'));
    }

    const queue = ctx.client.musicQueues.get(ctx.guild.id);
    if (!queue || !queue.playing || !queue.songs || queue.songs.length === 0) {
      return ctx.reply('❌ | ' + toSmallCaps('Tidak ada lagu yang sedang diputar.'));
    }

    const currentSong = queue.songs[0];

    if (currentSong.requesterId !== ctx.author.id && currentSong.requesterId !== ctx.client.user.id) {
      return ctx.reply('❌ | ' + toSmallCaps('Hanya orang yang merequest lagu ini yang bisa melakukan skip!'));
    }

    if (queue.player) {
      queue.player.stop();
      return ctx.reply('⏭️ | ' + toSmallCaps('Lagu berhasil di-skip.'));
    } else {
      return ctx.reply('❌ | ' + toSmallCaps('Terjadi kesalahan saat mencoba skip lagu.'));
    }
  }
};
