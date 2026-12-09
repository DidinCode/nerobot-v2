const { MessageFlags } = require('discord.js');

function normalize(payload) {
  if (typeof payload === 'string') return { content: payload };
  return { ...payload };
}

function fromMessage(client, message, args = []) {
  return {
    client,
    source: 'message',
    message,
    interaction: null,
    author: message.author,
    member: message.member,
    guild: message.guild,
    channel: message.channel,
    permissions: message.member?.permissions ?? null,
    args,
    prefix: client.config.prefix,
    reply(payload) {
      return message.reply({ allowedMentions: { repliedUser: false }, ...normalize(payload) });
    },
    send(payload) {
      return message.channel.send(normalize(payload));
    },
  };
}

function fromInteraction(client, interaction, args = []) {
  return {
    client,
    source: 'interaction',
    message: null,
    interaction,
    author: interaction.user,
    member: interaction.member,
    guild: interaction.guild,
    channel: interaction.channel,
    permissions: interaction.memberPermissions ?? null,
    args,
    prefix: client.config.prefix,
    reply(payload) {
      const opts = normalize(payload);
      opts.flags = (opts.flags ?? 0) | MessageFlags.Ephemeral;
      if (interaction.replied || interaction.deferred) return interaction.followUp(opts);
      return interaction.reply(opts);
    },
    send(payload) {
      return interaction.channel.send(normalize(payload));
    },
  };
}

module.exports = { fromMessage, fromInteraction };
