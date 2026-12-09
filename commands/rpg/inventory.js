const { EmbedBuilder } = require('discord.js');
const { toSmallCaps } = require('../../utils/format');
const { getInventorySummary } = require('../../utils/rpgManager');

module.exports = {
  name: 'inventory',
  aliases: ['inv', 'tas', 'ransel'],
  description: toSmallCaps('Lihat isi tas hasil mancing dan berburu'),
  usage: 'inventory [@user]',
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

    const lines = inv.list.length
      ? inv.list.map(
          item => `[${toSmallCaps(item.rarity)}] **${toSmallCaps(item.name)}** x${item.qty} — ${item.subtotal.toLocaleString('en-US')} ${toSmallCaps('Coins')}`
        )
      : [toSmallCaps('Tas masih kosong. Gunakan !mancing atau !berburu untuk mengumpulkan item.')];

    const avatarUrl = target.displayAvatarURL?.({ extension: 'png', size: 256 });
    const embed = new EmbedBuilder()
      .setColor(0x00c8ff)
      .setTitle(toSmallCaps(`[ Inventory // ${target.globalName || target.username} ]`))
      .setDescription(
        [
          `**${toSmallCaps('Saldo Koin')}:** ${inv.coins.toLocaleString('en-US')} ${toSmallCaps('Coins')}`,
          `**${toSmallCaps('Total Nilai Item')}:** ${inv.totalValue.toLocaleString('en-US')} ${toSmallCaps('Coins')}`,
          '',
          ...lines
        ].join('\n')
      )
      .setFooter({ text: toSmallCaps('Gunakan !jual all untuk menjual semua item atau !gift @teman untuk mengirim hadiah') });

    if (avatarUrl) embed.setThumbnail(avatarUrl);
    return ctx.reply({ embeds: [embed] });
  }
};
