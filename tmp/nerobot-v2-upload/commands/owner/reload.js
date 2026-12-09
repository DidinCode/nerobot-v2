module.exports = {
  name: 'reload',
  aliases: ['rl'],
  description: 'Muat ulang semua command tanpa restart bot',
  usage: 'reload',
  emoji: '🔄',
  ownerOnly: true,
  hidden: true,
  async execute(ctx) {
    await ctx.reply(`🔄 Fitur reload ditiadakan. Silakan matikan dan nyalakan ulang bot (restart).`);
  },
};
