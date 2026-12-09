const { EmbedBuilder } = require('discord.js');
const { toSmallCaps, formatDuration } = require('../../utils/format');
const { claimDaily, getUserRankStats } = require('../../utils/levelManager');
const { addCoins } = require('../../utils/rpgManager');
const { sendLevelUpNotification } = require('../../utils/levelUpNotifier');

module.exports = {
  name: 'daily',
  aliases: ['claim', 'klaim'],
  description: toSmallCaps('Klaim bonus koin dan XP harian setiap hari'),
  usage: 'daily',
  category: 'level',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply(toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    const result = claimDaily(ctx.guild.id, ctx.author);

    if (!result.ok) {
      const waitStr = formatDuration(result.remainingMs);
      const embed = new EmbedBuilder()
        .setColor(0x0284c7)
        .setTitle(toSmallCaps('[ Daily Claim Cooldown ]'))
        .setDescription(toSmallCaps(`Kamu sudah mengklaim hadiah harian.\nKlaim berikutnya tersedia dalam: ${waitStr}`));
      return ctx.reply({ embeds: [embed] });
    }

    const gainedCoins = 500 + Math.min(1000, (result.streak - 1) * 100);
    const totalCoins = addCoins(ctx.author.id, gainedCoins);
    const stats = getUserRankStats(ctx.guild.id, ctx.author.id);

    const embed = new EmbedBuilder()
      .setColor(0x00c8ff)
      .setTitle(toSmallCaps('[ Daily Reward Claimed ]'))
      .setDescription(
        [
          `**${toSmallCaps('Bonus Koin')}:** +${gainedCoins.toLocaleString('en-US')} ${toSmallCaps('Coins')}`,
          `**${toSmallCaps('Bonus XP')}:** +${result.gainedXp.toLocaleString('en-US')} XP`,
          `**${toSmallCaps('Streak Harian')}:** ${result.streak} ${toSmallCaps('Hari')}`,
          `**${toSmallCaps('Total Saldo')}:** ${totalCoins.toLocaleString('en-US')} ${toSmallCaps('Coins')}`,
          `**${toSmallCaps('Level Server')}:** ${stats.server.level} (#${stats.server.rank}) | **${toSmallCaps('Global')}:** #${stats.global.rank}`
        ].join('\n')
      );

    await ctx.reply({ embeds: [embed] });

    if (result.xpResult?.leveledUp) {
      await sendLevelUpNotification({
        channel: ctx.channel,
        guild: ctx.guild,
        user: ctx.author,
        newLevel: result.xpResult.newLevel,
        oldLevel: result.xpResult.oldLevel
      });
    }
  }
};
