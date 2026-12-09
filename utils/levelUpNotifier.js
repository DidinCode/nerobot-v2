const { AttachmentBuilder } = require('discord.js');
const { toSmallCaps } = require('./format');
const { getUserRankStats } = require('./levelManager');
const { renderLevelUpCard } = require('./levelCanvas');

async function sendLevelUpNotification({ channel, guild, user, newLevel, oldLevel }) {
  if (!channel || !guild || !user) return;
  try {
    const stats = getUserRankStats(guild.id, user.id);
    const prevLevel = typeof oldLevel === 'number' ? oldLevel : Math.max(0, newLevel - 1);

    const buffer = await renderLevelUpCard({
      username: user.globalName || user.username,
      avatarUrl: typeof user.displayAvatarURL === 'function' ? user.displayAvatarURL({ extension: 'png', size: 256 }) : '',
      oldLevel: prevLevel,
      newLevel,
      serverRank: stats.server.rank,
      globalRank: stats.global.rank,
      totalXp: stats.server.totalXp,
      currentXp: stats.server.currentXp,
      neededXp: stats.server.neededXp,
      pct: stats.server.pct,
      guildName: guild.name
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'levelup.png' });
    const text = `[ ${toSmallCaps('LEVEL UP')} ] <@${user.id}> ${toSmallCaps(`naik ke level ${newLevel}`)} | ${toSmallCaps(`server rank #${stats.server.rank}`)} | ${toSmallCaps(`global rank #${stats.global.rank}`)}`;

    await channel.send({
      content: text,
      files: [attachment],
      allowedMentions: { users: [user.id] }
    });
  } catch (err) {
    console.error('[LEVEL UP NOTIFY]', err);
  }
}

module.exports = { sendLevelUpNotification };
