const { buildVoicePanel } = require('../../utils/voiceManager');
const { getVoiceConnection } = require('@discordjs/voice');
const { toSmallCaps } = require('../../utils/format');

module.exports = {
  name: 'penjaga',
  aliases: [],
  description: 'Buka panel pengaturan penjaga voice channel 🛡️',
  category: 'utility',
  emoji: '🛡️',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply('❌ | ' + toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    const member = ctx.member;
    const voiceChannel = member?.voice?.channel;

    if (!voiceChannel) {
      return ctx.reply({
        content: '❌ Kamu harus berada di dalam voice channel terlebih dahulu untuk membuka panel penjaga!',
        flags: 64
      });
    }

    const activeMusic = ctx.client.musicQueues?.get(voiceChannel.guild.id);
    if (activeMusic && (activeMusic.playing || activeMusic.songs?.length > 0)) {
      return ctx.reply({
        content: '❌ | ' + toSmallCaps('Bot sedang memutar lagu! Gunakan !stop untuk menghentikan lagu terlebih dahulu sebelum mengaktifkan penjaga.'),
        flags: 64
      });
    }
    if (activeMusic) {
      ctx.client.clearMusicQueue?.(voiceChannel.guild.id);
    }

    const permissions = voiceChannel.permissionsFor(ctx.client.user);
    if (!permissions?.has('Connect') || !permissions?.has('ViewChannel')) {
      return ctx.reply({
        content: '❌ | ' + toSmallCaps('Bot tidak memiliki izin untuk bergabung ke Voice Channel tersebut.'),
        flags: 64
      });
    }

    await ctx.client.setGuardVoiceChannel(voiceChannel.guild, voiceChannel.id);
    const connection = getVoiceConnection(voiceChannel.guild.id);
    if (!connection || connection.joinConfig.channelId !== voiceChannel.id) {
      await ctx.client.joinGuardVoiceChannel(voiceChannel.guild.id);
    }

    const panel = buildVoicePanel(ctx.client, member, voiceChannel);
    return ctx.reply(panel);
  }
};
