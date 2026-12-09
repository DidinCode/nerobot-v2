const { AttachmentBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { toSmallCaps } = require('../../utils/format');
const { getServerLeaderboard, getGlobalLeaderboard } = require('../../utils/levelManager');
const { renderLeaderboard } = require('../../utils/levelCanvas');

function buildLbRow(mode, disabled = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('lb_mode_server')
      .setLabel(toSmallCaps('Server Leaderboard'))
      .setStyle(mode === 'server' ? ButtonStyle.Primary : ButtonStyle.Secondary)
      .setDisabled(disabled || mode === 'server'),
    new ButtonBuilder()
      .setCustomId('lb_mode_global')
      .setLabel(toSmallCaps('Global Leaderboard'))
      .setStyle(mode === 'global' ? ButtonStyle.Primary : ButtonStyle.Secondary)
      .setDisabled(disabled || mode === 'global')
  );
}

async function generateLeaderboardAttachment(client, guild, mode) {
  const entries = mode === 'global'
    ? getGlobalLeaderboard(5)
    : getServerLeaderboard(guild.id, 5);

  const enriched = await Promise.all(entries.map(async (entry) => {
    let username = entry.username;
    let avatar = entry.avatar;
    try {
      const user = client.users.cache.get(entry.userId) || await client.users.fetch(entry.userId).catch(() => null);
      if (user) {
        username = user.globalName || user.username;
        avatar = user.displayAvatarURL({ extension: 'png', size: 256 });
      }
    } catch {}
    return { ...entry, username, avatar };
  }));

  const buffer = await renderLeaderboard({
    title: mode === 'global' ? 'NERO GLOBAL LEADERBOARD' : 'NERO SERVER LEADERBOARD',
    subtitle: mode === 'global'
      ? 'TOP 5 UNITS  //  ALL SERVERS CROSS-RANKING'
      : `TOP 5 UNITS  //  ${guild.name.toUpperCase()}`,
    entries: enriched,
    mode
  });

  return new AttachmentBuilder(buffer, { name: `leaderboard_${mode}.png` });
}

module.exports = {
  name: 'leaderboard',
  aliases: ['lb', 'top'],
  description: toSmallCaps('Lihat papan peringkat XP server dan global'),
  usage: 'leaderboard [global]',
  category: 'level',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply(toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    let mode = ctx.args?.[0]?.toLowerCase() === 'global' ? 'global' : 'server';

    const attachment = await generateLeaderboardAttachment(ctx.client, ctx.guild, mode);
    const msg = await ctx.reply({
      files: [attachment],
      components: [buildLbRow(mode, false)]
    });

    if (!msg || !msg.createMessageComponentCollector) return;

    const collector = msg.createMessageComponentCollector({ time: 120000 });
    collector.on('collect', async (i) => {
      if (i.user.id !== ctx.author.id) {
        return i.reply({
          content: toSmallCaps('Hanya pemanggil command yang dapat mengganti tampilan leaderboard.'),
          flags: 64
        });
      }

      mode = i.customId === 'lb_mode_global' ? 'global' : 'server';
      await i.deferUpdate().catch(() => {});
      const updated = await generateLeaderboardAttachment(ctx.client, ctx.guild, mode);
      await i.editReply({
        files: [updated],
        components: [buildLbRow(mode, false)]
      }).catch(() => {});
    });

    collector.on('end', () => {
      msg.edit({ components: [buildLbRow(mode, true)] }).catch(() => {});
    });
  }
};
