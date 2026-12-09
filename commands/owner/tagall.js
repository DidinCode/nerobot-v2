const { toSmallCaps } = require('../../utils/format');

module.exports = {
  name: 'tagall',
  description: 'Tag everyone secara tersembunyi dengan pesan',
  category: 'owner',
  guildOnly: true,
  async execute(ctx) {
    const isBotOwner = ctx.author.id === ctx.client.config.ownerId;
    const isGuildOwner = ctx.guild && ctx.author.id === ctx.guild.ownerId;

    if (!isBotOwner && !isGuildOwner) {
      return ctx.reply('❌ Command ini khusus **Owner Bot** dan **Owner Server**.');
    }

    if (!ctx.args.length) {
      return ctx.reply('❌ Format: `!tagall <pesan>`');
    }

    let messageText = ctx.args.join(' ');

    const removeEmojis = (str) => {
      if (!str) return '';
      let s = str.replace(/<a?:.+?:\d+>/g, '');
      return s.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '');
    };

    const noEmojiMessage = removeEmojis(messageText);
    const smallCapsMessage = toSmallCaps(noEmojiMessage);

    if (ctx.message) {
      ctx.message.delete().catch(() => {});
    }

    const msg = await ctx.send({
      content: `${smallCapsMessage} @everyone`,
      allowedMentions: { parse: ['everyone'] }
    });

    await msg.edit({
      content: smallCapsMessage,
      allowedMentions: { parse: [] }
    }).catch(() => {});
  }
};
