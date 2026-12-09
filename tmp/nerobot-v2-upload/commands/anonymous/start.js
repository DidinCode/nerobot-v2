const anonChat = require('../../utils/anonymousChat');

module.exports = {
  name: 'start',
  description: 'Mulai obrolan anonymous',
  category: 'anonymous',
  async execute(context) {
    const { toSmallCaps } = require('../../utils/format');
    const { client, author, guild } = context;
    const res = await anonChat.showWelcome(client, author.id);

    if (res.error) {
      return context.reply(res.error);
    }

    if (guild) {
      try {
        await author.send(res.payload);
        return context.reply({ content: toSmallCaps('cek pesan pribadi (dm) kamu untuk memulai anonymous chat!'), ephemeral: true });
      } catch (err) {
        return context.reply({ content: toSmallCaps('bot tidak bisa mengirim pesan dm kepadamu. pastikan dm kamu terbuka!'), ephemeral: true });
      }
    } else {
      return context.reply(res.payload);
    }
  }
};
