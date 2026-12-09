const { Collection } = require('discord.js');
const cooldowns = new Collection();

async function runCommand(command, ctx) {
  const { config } = ctx.client;
  const isOwner = ctx.author.id === config.ownerId;
  if (command.ownerOnly && !isOwner) {
    return ctx.reply('❌ Command ini khusus **owner bot**.');
  }
  if ((command.guildOnly || command.permissions?.length) && !ctx.guild) {
    return ctx.reply('❌ Command ini cuma bisa dipakai di dalam server.');
  }
  if (command.permissions?.length && !isOwner) {
    const missing = ctx.permissions ? ctx.permissions.missing(command.permissions) : command.permissions;
    if (missing.length) {
      return ctx.reply(`❌ Kamu butuh izin: ${missing.map((p) => `\`${p}\``).join(', ')}`);
    }
  }
  if (command.botPermissions?.length && ctx.guild) {
    const me = ctx.guild.members.me ?? (await ctx.guild.members.fetchMe().catch(() => null));
    const missing = me ? me.permissions.missing(command.botPermissions) : [];
    if (missing.length) {
      return ctx.reply(`❌ Bot butuh izin: ${missing.map((p) => `\`${p}\``).join(', ')}`);
    }
  }
  if (!isOwner) {
    const seconds = command.cooldown ?? config.cooldown;
    if (!cooldowns.has(command.name)) cooldowns.set(command.name, new Collection());
    const stamps = cooldowns.get(command.name);
    const expires = (stamps.get(ctx.author.id) || 0) + seconds * 1000;
    if (Date.now() < expires) {
      const left = ((expires - Date.now()) / 1000).toFixed(1);
      return ctx.reply(`⏳ Tunggu **${left} detik** lagi sebelum pakai \`${command.name}\`.`);
    }
    stamps.set(ctx.author.id, Date.now());
    setTimeout(() => stamps.delete(ctx.author.id), seconds * 1000);
  }

  const displayName = ctx.member?.displayName || ctx.author?.displayName || ctx.author?.globalName || ctx.author?.username || 'User';
  const location = ctx.guild ? `${ctx.guild.name}${ctx.channel?.name ? ` • #${ctx.channel.name}` : ''}` : 'DM';
  const cmdStr = ctx.args && ctx.args.length ? `${ctx.prefix || '!'}${command.name} ${ctx.args.join(' ')}` : `${ctx.prefix || '!'}${command.name}`;
  const logger = require('./logger');
  logger.command(cmdStr, displayName, location);

  try {
    await command.execute(ctx);
  } catch (err) {
    logger.error(`Error di command ${command.name}:`, err);
    await ctx.reply('⚠️ Waduh, terjadi error saat menjalankan command ini.').catch(() => {});
  }
}
module.exports = { runCommand };
