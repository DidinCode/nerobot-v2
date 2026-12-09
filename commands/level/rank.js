const { AttachmentBuilder } = require('discord.js');
const { toSmallCaps } = require('../../utils/format');
const { getUserRankStats } = require('../../utils/levelManager');
const { renderRankCard } = require('../../utils/levelCanvas');

module.exports = {
  name: 'rank',
  aliases: ['level', 'lvl'],
  description: toSmallCaps('Lihat kartu level dan peringkat XP kamu di server'),
  usage: 'rank [@user]',
  category: 'level',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply(toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    let targetUser = ctx.message?.mentions?.users?.first?.() || null;
    if (!targetUser && ctx.args?.[0]) {
      const cleanedId = ctx.args[0].replace(/[<@!>]/g, '');
      if (/^\d{17,20}$/.test(cleanedId)) {
        targetUser = await ctx.client.users.fetch(cleanedId).catch(() => null);
      }
    }
    if (!targetUser) targetUser = ctx.author;

    const stats = getUserRankStats(ctx.guild.id, targetUser.id);
    const active = stats.server;

    const buffer = await renderRankCard({
      username: targetUser.globalName || targetUser.username,
      avatarUrl: targetUser.displayAvatarURL({ extension: 'png', size: 256 }),
      serverRank: active.rank,
      level: active.level,
      currentXp: active.currentXp,
      neededXp: active.neededXp,
      totalXp: active.totalXp,
      pct: active.pct,
      messages: active.messages,
      voiceSeconds: active.voiceSeconds,
      guildName: ctx.guild.name
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'rank.png' });
    return ctx.reply({ files: [attachment] });
  }
};
