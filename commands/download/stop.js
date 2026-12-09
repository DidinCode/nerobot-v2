const { getVoiceConnection } = require('@discordjs/voice');
const { toSmallCaps } = require('../../utils/format');

module.exports = {
  name: 'stop',
  aliases: ['leave', 'dc', 'disconnect'],
  description: 'Menghentikan lagu atau penjaga voice channel',
  category: 'download',
  async execute(ctx) {
    if (!ctx.guild) {
      const anonChat = require('../../utils/anonymousChat');
      const res = await anonChat.stop(ctx.client, ctx.author.id);
      if (res.error) return ctx.reply(res.error);
      if (res.success) return ctx.reply(res.success);
      return;
    }

    const guildId = ctx.guild.id;
    const connection = getVoiceConnection(guildId);
    const queue = ctx.client.musicQueues?.get(guildId);
    const isGuarding = ctx.client.guardVoiceChannels?.has(guildId);

    // Mode lagu (!play)
    if (queue && (queue.playing || (queue.songs && queue.songs.length > 0) || !isGuarding)) {
      if (queue.songs && queue.songs.length > 0) {
        const currentSong = queue.songs[0];
        if (currentSong.requesterId !== ctx.author.id && currentSong.requesterId !== ctx.client.user.id) {
          return ctx.reply('❌ | ' + toSmallCaps('Hanya orang yang merequest lagu ini yang bisa melakukan stop!'));
        }
      }

      if (ctx.client.clearMusicQueue) {
        ctx.client.clearMusicQueue(guildId);
      } else {
        queue.stopped = true;
        queue.songs = [];
        if (queue.player) queue.player.stop();
        ctx.client.musicQueues.delete(guildId);
      }

      if (connection) connection.destroy();
      return ctx.reply('⏹️ | ' + toSmallCaps('Berhasil menghentikan pemutaran lagu dan keluar dari voice channel.'));
    }

    // Mode penjaga (!penjaga)
    if (isGuarding) {
      if (ctx.client.stopGuardVoiceChannel) {
        await ctx.client.stopGuardVoiceChannel(guildId);
      } else {
        ctx.client.guardVoiceChannels.delete(guildId);
        ctx.client.saveGuardVoiceChannels?.();
        if (connection) connection.destroy();
      }
      return ctx.reply('🛡️ | ' + toSmallCaps('Berhasil menghentikan penjaga voice channel dan keluar dari voice channel.'));
    }

    if (connection) {
      connection.destroy();
      return ctx.reply('⏹️ | ' + toSmallCaps('Berhasil keluar dari voice channel.'));
    }

    return ctx.reply('❌ | ' + toSmallCaps('Bot sedang tidak berada di dalam voice channel.'));
  }
};
