const { buildVoicePanel } = require('../../utils/voiceManager');
const { getVoiceConnection } = require('@discordjs/voice');

module.exports = {
  name: 'penjaga',
  aliases: [],
  description: 'Buka panel pengaturan penjaga voice channel 🛡️',
  category: 'utility',
  emoji: '🛡️',
  async execute(ctx) {
    const member = ctx.member;
    const voiceChannel = member?.voice?.channel;

    if (!voiceChannel) {
      return ctx.reply({
        content: '❌ Kamu harus berada di dalam voice channel terlebih dahulu untuk membuka panel penjaga!',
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
