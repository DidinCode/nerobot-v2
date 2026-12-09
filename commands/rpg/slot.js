const { AttachmentBuilder } = require('discord.js');
const { toSmallCaps } = require('../../utils/format');
const { getUser, spinSlot } = require('../../utils/rpgManager');
const { renderSlotCard } = require('../../utils/rpgCanvas');

module.exports = {
  name: 'slot',
  aliases: ['slots', 'judi'],
  description: toSmallCaps('Mainkan mesin slot cyber dengan taruhan Nero Coins'),
  usage: 'slot <taruhan | all>',
  category: 'rpg',
  async execute(ctx) {
    if (!ctx.guild) {
      return ctx.reply(toSmallCaps('Command ini hanya bisa digunakan di dalam server.'));
    }

    const arg = ctx.args?.[0]?.trim().toLowerCase();
    if (!arg) {
      return ctx.reply(toSmallCaps('Masukkan jumlah taruhan! Contoh: !slot 100 atau !slot all'));
    }

    const userData = getUser(ctx.author.id);
    const bet = arg === 'all' ? Math.min(50000, userData.coins) : parseInt(arg, 10);

    if (isNaN(bet)) {
      return ctx.reply(toSmallCaps('Taruhan harus berupa angka atau "all". Contoh: !slot 100'));
    }

    const res = spinSlot(ctx.author.id, bet);
    if (!res.ok) {
      return ctx.reply(toSmallCaps(res.error));
    }

    const buffer = await renderSlotCard({
      username: ctx.author.globalName || ctx.author.username,
      avatarUrl: ctx.author.displayAvatarURL({ extension: 'png', size: 256 }),
      reels: res.reels,
      bet: res.bet,
      multiplier: res.multiplier,
      payout: res.payout,
      net: res.net,
      outcome: res.outcome,
      coins: res.coins
    });

    const attachment = new AttachmentBuilder(buffer, { name: 'slot.png' });
    const summary = res.payout > 0
      ? `[ ${toSmallCaps('SLOT')} ] <@${ctx.author.id}> ${toSmallCaps(`menang +${res.payout.toLocaleString('en-US')} coins (${res.outcome} ${res.multiplier}x)`)}`
      : `[ ${toSmallCaps('SLOT')} ] <@${ctx.author.id}> ${toSmallCaps(`belum beruntung (-${res.bet.toLocaleString('en-US')} coins)`)}`;

    return ctx.reply({
      content: summary,
      files: [attachment],
      allowedMentions: { users: [ctx.author.id] }
    });
  }
};
