const { EmbedBuilder } = require('discord.js');
const { toSmallCaps } = require('../../utils/format');
const { giftCoins, giftItem } = require('../../utils/rpgManager');

module.exports = {
  name: 'gift',
  aliases: ['transfer', 'tf', 'pay', 'kirim'],
  description: toSmallCaps('Kirim Nero Coins atau item inventory ke teman'),
  usage: 'gift <@user> <jumlah koin | nama item> [jumlah]',
  category: 'rpg',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply(toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    const args = ctx.args || [];
    let target = ctx.message?.mentions?.users?.first?.() || null;

    if (!target && args[0]) {
      const id = args[0].replace(/[<@!>]/g, '');
      if (/^\d{17,20}$/.test(id)) {
        target = await ctx.client.users.fetch(id).catch(() => null);
      }
    }

    if (!target || args.length < 2) {
      return ctx.reply(
        toSmallCaps('Format salah! Contoh:\n!gift @teman 500\n!gift @teman naga 1')
      );
    }

    if (target.bot) {
      return ctx.reply(toSmallCaps('Tidak bisa mengirim gift ke bot.'));
    }
    if (target.id === ctx.author.id) {
      return ctx.reply(toSmallCaps('Tidak bisa mengirim gift ke diri sendiri.'));
    }

    const payloadArgs = args.slice(1);

    // Cek apakah argumen kedua langsung angka (kirim koin)
    if (payloadArgs.length === 1 && /^\d+$/.test(payloadArgs[0])) {
      const amount = parseInt(payloadArgs[0], 10);
      const res = giftCoins(ctx.author.id, target.id, amount);
      if (!res.ok) {
        return ctx.reply(toSmallCaps(res.error));
      }

      const embed = new EmbedBuilder()
        .setColor(0x00c8ff)
        .setTitle(toSmallCaps('[ Gift // Transfer Koin ]'))
        .setDescription(
          [
            `**${toSmallCaps('Pengirim')}:** <@${ctx.author.id}>`,
            `**${toSmallCaps('Penerima')}:** <@${target.id}>`,
            `**${toSmallCaps('Jumlah')}:** ${res.amount.toLocaleString('en-US')} ${toSmallCaps('Coins')}`,
            `**${toSmallCaps('Sisa Saldo')}:** ${res.senderCoins.toLocaleString('en-US')} ${toSmallCaps('Coins')}`
          ].join('\n')
        );

      return ctx.reply({
        embeds: [embed],
        allowedMentions: { users: [target.id] }
      });
    }

    // Kirim item (opsional angka di akhir)
    let qty = 1;
    let itemTokens = [...payloadArgs];
    const lastToken = itemTokens[itemTokens.length - 1];
    if (itemTokens.length > 1 && /^\d+$/.test(lastToken)) {
      qty = parseInt(lastToken, 10);
      itemTokens.pop();
    }

    const itemQuery = itemTokens.join(' ').trim();
    const res = giftItem(ctx.author.id, target.id, itemQuery, qty);
    if (!res.ok) {
      return ctx.reply(toSmallCaps(res.error));
    }

    const embed = new EmbedBuilder()
      .setColor(0x00c8ff)
      .setTitle(toSmallCaps('[ Gift // Kirim Item ]'))
      .setDescription(
        [
          `**${toSmallCaps('Pengirim')}:** <@${ctx.author.id}>`,
          `**${toSmallCaps('Penerima')}:** <@${target.id}>`,
          `**${toSmallCaps('Item')}:** ${toSmallCaps(res.item.name)} (${toSmallCaps(res.item.rarity)}) x${res.amount}`,
          `**${toSmallCaps('Sisa Di Tas')}:** ${res.remaining}x`
        ].join('\n')
      );

    return ctx.reply({
      embeds: [embed],
      allowedMentions: { users: [target.id] }
    });
  }
};
