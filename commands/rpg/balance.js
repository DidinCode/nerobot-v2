const { EmbedBuilder } = require('discord.js');
const { toSmallCaps } = require('../../utils/format');
const { getUserRankStats } = require('../../utils/levelManager');
const { getInventorySummary } = require('../../utils/rpgManager');

module.exports = {
  name: 'balance',
  aliases: ['bal', 'uang', 'koin', 'dompet'],
  description: toSmallCaps('Lihat saldo Nero Coins, level, dan statistik RPG kamu'),
  usage: 'balance [@user]',
  category: 'rpg',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply(toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    let target = ctx.message?.mentions?.users?.first?.() || null;
    if (!target && ctx.args?.[0]) {
      const id = ctx.args[0].replace(/[<@!>]/g, '');
      if (/^\d{17,20}$/.test(id)) {
        target = await ctx.client.users.fetch(id).catch(() => null);
      }
    }
    if (!target) target = ctx.author;

    const inv = getInventorySummary(target.id);
    const rankStats = getUserRankStats(ctx.guild.id, target.id);

    const avatarUrl = target.displayAvatarURL?.({ extension: 'png', size: 256 });
    const embed = new EmbedBuilder()
      .setColor(0x00c8ff)
      .setTitle(toSmallCaps(`[ Wallet // ${target.globalName || target.username} ]`))
      .setDescription(
        [
          `**${toSmallCaps('Saldo Koin')}:** ${inv.coins.toLocaleString('en-US')} ${toSmallCaps('Coins')}`,
          `**${toSmallCaps('Nilai Tas')}:** ${inv.totalValue.toLocaleString('en-US')} ${toSmallCaps('Coins')} (${inv.totalQty} ${toSmallCaps('Item')})`,
          `**${toSmallCaps('Level Server')}:** ${rankStats.server.level} (#${rankStats.server.rank})`,
          `**${toSmallCaps('Level Global')}:** ${rankStats.global.level} (#${rankStats.global.rank})`,
          `**${toSmallCaps('Total Mancing')}:** ${inv.stats.fishCaught || 0} | **${toSmallCaps('Berburu')}:** ${inv.stats.huntCount || 0}`,
          `**${toSmallCaps('Slot Menang')}:** ${inv.stats.slotWins || 0}/${inv.stats.slotSpins || 0}`
        ].join('\n')
      );

    if (avatarUrl) embed.setThumbnail(avatarUrl);
    return ctx.reply({ embeds: [embed] });
  }
};
