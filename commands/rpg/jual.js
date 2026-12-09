const { EmbedBuilder } = require('discord.js');
const { toSmallCaps } = require('../../utils/format');
const { sellInventory } = require('../../utils/rpgManager');

module.exports = {
  name: 'jual',
  aliases: ['sell'],
  description: toSmallCaps('Jual hasil mancing dan berburu menjadi Nero Coins'),
  usage: 'jual [all | nama item]',
  category: 'rpg',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply(toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    const query = ctx.args?.length ? ctx.args.join(' ') : 'all';
    const res = sellInventory(ctx.author.id, query);

    if (!res.ok) {
      return ctx.reply(toSmallCaps(res.error));
    }

    const embed = new EmbedBuilder()
      .setColor(0x00c8ff)
      .setTitle(toSmallCaps('[ Market // Penjualan Berhasil ]'))
      .setDescription(
        [
          `**${toSmallCaps('Item Terjual')}:** ${toSmallCaps(res.itemName)} (x${res.soldCount})`,
          `**${toSmallCaps('Pendapatan')}:** +${res.earned.toLocaleString('en-US')} ${toSmallCaps('Coins')}`,
          `**${toSmallCaps('Total Saldo')}:** ${res.coins.toLocaleString('en-US')} ${toSmallCaps('Coins')}`
        ].join('\n')
      );

    return ctx.reply({ embeds: [embed] });
  }
};
