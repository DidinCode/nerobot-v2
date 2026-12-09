const { buildMainMenu } = require('../../utils/menu');

module.exports = {
  name: 'menu',
  aliases: ['help', 'h', 'start'],
  description: 'Tampilkan panel menu Nero Bot',
  usage: 'menu',
  emoji: '📋',
  hidden: true,
  async execute(ctx) {
    await ctx.reply(buildMainMenu(ctx));
  },
};
