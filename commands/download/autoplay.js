const { getVoiceConnection } = require('@discordjs/voice');
const { toSmallCaps } = require('../../utils/format');

module.exports = {
  name: 'autoplay',
  aliases: ['ap'],
  description: 'Mengaktifkan atau menonaktifkan fitur Auto Play lagu serupa',
  category: 'download',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply('❌ | ' + toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    const connection = getVoiceConnection(ctx.guild.id);
    const queue = ctx.client.musicQueues?.get(ctx.guild.id);

    if (!connection || !queue) {
      return ctx.reply('❌ | ' + toSmallCaps('Bot sedang tidak memutar lagu di voice channel.'));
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
