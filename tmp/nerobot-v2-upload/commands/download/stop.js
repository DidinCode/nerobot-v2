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
  name: 'stop',
  aliases: ['leave', 'dc', 'disconnect'],
  description: 'Menghentikan lagu dan keluar dari voice channel',
  category: 'download',
  async execute(ctx) {
    const connection = getVoiceConnection(ctx.guild.id);

    if (!connection) {
      return ctx.reply('❌ | ' + toSmallCaps('Bot sedang tidak berada di dalam voice channel.'));
    }

    if (ctx.client.musicQueues) {
      const queue = ctx.client.musicQueues.get(ctx.guild.id);
      if (queue) {
        if (queue.songs && queue.songs.length > 0) {
          const currentSong = queue.songs[0];
          if (currentSong.requesterId !== ctx.author.id && currentSong.requesterId !== ctx.client.user.id) {
            return ctx.reply('❌ | ' + toSmallCaps('Hanya orang yang merequest lagu ini yang bisa melakukan stop!'));
          }
        }
        queue.stopped = true;
        queue.songs = [];
        if (queue.player) {
          queue.player.stop();
        }
      }
      ctx.client.musicQueues.delete(ctx.guild.id);
    }

    connection.destroy();

    return ctx.reply('⏹️ | ' + toSmallCaps('Berhasil menghentikan pemutaran lagu dan keluar dari voice channel.'));
  }
};
