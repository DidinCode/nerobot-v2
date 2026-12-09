const anonChat = require('../../utils/anonymousChat');

module.exports = {
  name: 'next',
  description: 'Ganti partner obrolan anonymous',
  category: 'anonymous',
  async execute(context) {
    const { toSmallCaps } = require('../../utils/format');
    const { client, author, guild } = context;
    if (guild) {
      return context.reply(toSmallCaps(client.config.anonymous?.messages?.onlyDm || 'command ini hanya bisa digunakan di dm (pribadi) bot.'));
    }

    const res = await anonChat.next(client, author.id);
    if (res.error) {
      return context.reply(res.error);
    } else if (res.success && res.success !== 'matched') {
      return context.reply(res.success);
    }
  }
};
