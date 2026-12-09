const { AttachmentBuilder } = require('discord.js');
const { toSmallCaps, formatDuration } = require('../../utils/format');
const { addXp } = require('../../utils/levelManager');
const { doFishing, RARITY_COLORS } = require('../../utils/rpgManager');
const { renderRpgActionCard } = require('../../utils/rpgCanvas');
const { sendLevelUpNotification } = require('../../utils/levelUpNotifier');

module.exports = {
  name: 'mancing',
  aliases: ['fish', 'fishing'],
  description: toSmallCaps('Mancing ikan cyber untuk mendapatkan item, koin, dan XP'),
  usage: 'mancing',
  category: 'rpg',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply(toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    const res = doFishing(ctx.author.id);
    if (!res.ok) {
      return ctx.reply(toSmallCaps(`Tunggu ${formatDuration(res.remainingMs)} sebelum melempar kail lagi.`));
    }

    const xpRes = addXp(ctx.guild.id, ctx.author, res.xpGained);

    const buffer = await renderRpgActionCard({
      mode: 'fishing',
      username: ctx.author.globalName || ctx.author.username,
      avatarUrl: ctx.author.displayAvatarURL({ extension: 'png', size: 256 }),
      item: res.item,
      qty: res.qty,
      bonusCoins: res.bonusCoins,
      xpGained: res.xpGained,
      totalCoins: res.coins,
      rarityColor: RARITY_COLORS[res.item.rarity] || '#00c8ff'
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'mancing.png' });
    await ctx.reply({
      content: `[ ${toSmallCaps('MANCING')} ] <@${ctx.author.id}> ${toSmallCaps(`mendapatkan ${res.item.name} (${res.item.rarity}) | +${res.bonusCoins} coins | +${res.xpGained} xp`)}`,
      files: [attachment],
      allowedMentions: { users: [ctx.author.id] }
    });

    if (xpRes?.leveledUp) {
      await sendLevelUpNotification({
        channel: ctx.channel,
        guild: ctx.guild,
        user: ctx.author,
        newLevel: xpRes.newLevel,
        oldLevel: xpRes.oldLevel
      });
    }
  }
};
