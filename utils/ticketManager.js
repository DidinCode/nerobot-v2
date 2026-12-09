const {
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const webDb = require('../website/db');
const { toSmallCaps } = require('./format');

async function setupTicketPanel(client, guildId, options = {}) {
  try {
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) {
      throw new Error(toSmallCaps('server tidak ditemukan atau bot belum bergabung.'));
    }

    const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
    if (!botMember || (!botMember.permissions.has(PermissionFlagsBits.ManageChannels) && !botMember.permissions.has(PermissionFlagsBits.Administrator))) {
      throw new Error(toSmallCaps('bot tidak memiliki izin manage channels atau administrator di server ini. harap berikan izin kelola saluran ke role bot di server settings.'));
    }

    const config = await webDb.getGuildConfig(guildId);

    const categoryName = (options.ticketCategoryName || config.ticketCategoryName || 'TIKET SUPPORT').trim();
    const channelName = (options.ticketChannelName || config.ticketChannelName || 'open-ticket').trim().toLowerCase().replace(/\s+/g, '-');
    const rawTitle = (options.ticketTitle || config.ticketTitle || 'Bantuan').trim();
    const rawMessage = (options.ticketMessage || config.ticketMessage || 'Untuk membuat tiket, silakan klik tombol Buat Tiket di bawah ini.').trim();
    const ticketTitle = toSmallCaps(rawTitle);
    const ticketMessage = toSmallCaps(rawMessage);
    const ticketRoleId = (options.ticketRoleId !== undefined ? options.ticketRoleId : (config.ticketRoleId || ''));

    let category = null;
    if (config.ticketCategoryId) {
      category = guild.channels.cache.get(config.ticketCategoryId) || await guild.channels.fetch(config.ticketCategoryId).catch(() => null);
    }
    if (!category || category.type !== ChannelType.GuildCategory) {
      category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name.toLowerCase() === categoryName.toLowerCase());
      if (!category) {
        category = await guild.channels.create({
          name: categoryName,
          type: ChannelType.GuildCategory
        });
      }
    }

    let channel = null;
    if (config.ticketChannelId) {
      channel = guild.channels.cache.get(config.ticketChannelId) || await guild.channels.fetch(config.ticketChannelId).catch(() => null);
    }
    if (!channel || channel.type !== ChannelType.GuildText) {
      channel = guild.channels.cache.find(c => c.type === ChannelType.GuildText && c.parentId === category.id && c.name.toLowerCase() === channelName);
    }

    const everyoneOverwrites = {
      id: guild.roles.everyone.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AddReactions
      ],
      deny: [
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.SendMessagesInThreads,
        PermissionFlagsBits.CreatePublicThreads,
        PermissionFlagsBits.CreatePrivateThreads
      ]
    };

    const botOverwrites = {
      id: client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.EmbedLinks,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.ManageMessages,
        PermissionFlagsBits.AddReactions
      ]
    };

    const overwrites = [everyoneOverwrites, botOverwrites];

    if (!channel) {
      channel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: toSmallCaps('saluran pembuatan tiket bantuan support nero bot'),
        permissionOverwrites: overwrites
      });
    } else {

      if (channel.parentId !== category.id) {
        await channel.setParent(category.id, { lockPermissions: false }).catch(() => {});
      }
      await channel.permissionOverwrites.set(overwrites).catch(() => {});
    }

    const ticketEmbed = new EmbedBuilder()
      .setColor(0x2ecc71)
      .setTitle(ticketTitle)
      .setDescription(ticketMessage)
      .setFooter({ text: toSmallCaps('nero bot') });

    const createButton = new ButtonBuilder()
      .setCustomId('ticket_create')
      .setLabel(toSmallCaps('Buat Tiket'))
      .setStyle(ButtonStyle.Secondary);

    const row = new ActionRowBuilder().addComponents(createButton);

    let panelMessage = null;
    if (config.ticketMessageId) {
      try {
        panelMessage = await channel.messages.fetch(config.ticketMessageId);
      } catch (e) {
        panelMessage = null;
      }
    }

    if (panelMessage) {
      await panelMessage.edit({
        embeds: [ticketEmbed],
        components: [row]
      });
    } else {
      panelMessage = await channel.send({
        embeds: [ticketEmbed],
        components: [row]
      });
    }

    await webDb.saveGuildConfig(guildId, {
      ticketEnabled: 1,
      ticketCategoryId: category.id,
      ticketCategoryName: category.name,
      ticketChannelId: channel.id,
      ticketChannelName: channel.name,
      ticketMessageId: panelMessage.id,
      ticketRoleId: ticketRoleId,
      ticketTitle: rawTitle,
      ticketMessage: rawMessage
    });

    return {
      success: true,
      categoryId: category.id,
      channelId: channel.id,
      messageId: panelMessage.id
    };
  } catch (err) {
    console.error('[SETUP TICKET PANEL ERROR]', err);
    throw err;
  }
}

async function handleTicketInteraction(client, interaction) {
  if (!interaction.isButton()) return false;

  const { customId, guild, user, member, channel } = interaction;
  if (!guild) return false;

  if (customId === 'ticket_create') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral }).catch(() => {});

    try {
      const config = await webDb.getGuildConfig(guild.id);

      const activeTicket = await webDb.getActiveTicket(guild.id, user.id);
      if (activeTicket) {
        const existingChannel = guild.channels.cache.get(activeTicket.channelId) ||
          await guild.channels.fetch(activeTicket.channelId).catch(() => null);

        if (existingChannel) {
          return await interaction.editReply({
            content: `${toSmallCaps('anda sudah memiliki tiket aktif di')} <#${existingChannel.id}>. ${toSmallCaps('harap selesaikan tiket tersebut terlebih dahulu.')}`
          });
        } else {

          await webDb.closeTicket(activeTicket.channelId, 'SYSTEM_AUTO_PURGE');
        }
      }

      const ticketNum = await webDb.getNextTicketNumber(guild.id);
      const ticketChannelName = `ticket-${String(ticketNum).padStart(2, '0')}`;

      const overwrites = [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel]
        },
        {
          id: user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.AddReactions
          ]
        },
        {
          id: client.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ManageMessages
          ]
        }
      ];

      if (guild.ownerId && guild.ownerId !== user.id) {
        overwrites.push({
          id: guild.ownerId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.ManageChannels
          ]
        });
      }

      if (config.ticketRoleId && guild.roles.cache.has(config.ticketRoleId)) {
        overwrites.push({
          id: config.ticketRoleId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks
          ]
        });
      }

      const categoryId = config.ticketCategoryId || null;
      const ticketChannel = await guild.channels.create({
        name: ticketChannelName,
        type: ChannelType.GuildText,
        parent: categoryId,
        topic: `${toSmallCaps('tiket bantuan')} #${String(ticketNum).padStart(2, '0')} ${toSmallCaps('dibuka oleh')} ${user.tag} (${user.id})`,
        permissionOverwrites: overwrites
      });

      await webDb.createTicket(guild.id, ticketChannel.id, user.id, ticketNum);

      const welcomeEmbed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle(toSmallCaps(`tiket #${String(ticketNum).padStart(2, '0')}`))
        .setDescription(
          `${toSmallCaps('halo')} <@${user.id}>! ${toSmallCaps('selamat datang di tiket bantuan anda.')}\n\n` +
          `${toSmallCaps('silakan sampaikan kendala atau pertanyaan anda secara rinci di sini. owner dan staf akan segera merespons.')}\n\n` +
          `${toSmallCaps('klik tombol tutup tiket di bawah untuk menyelesaikan tiket ini.')}`
        )
        .setFooter({ text: toSmallCaps('nero bot') })
        .setTimestamp();

      const closeButton = new ButtonBuilder()
        .setCustomId('ticket_close')
        .setLabel(toSmallCaps('Tutup Tiket'))
        .setStyle(ButtonStyle.Danger);

      const actionRow = new ActionRowBuilder().addComponents(closeButton);

      const mentionRole = config.ticketRoleId ? `<@&${config.ticketRoleId}>` : '';
      await ticketChannel.send({
        content: `<@${user.id}> ${mentionRole}`,
        embeds: [welcomeEmbed],
        components: [actionRow]
      });

      await interaction.editReply({
        content: `${toSmallCaps('tiket berhasil dibuat!')} ${toSmallCaps('buka saluran:')} <#${ticketChannel.id}>`
      });

      return true;
    } catch (err) {
      console.error('[TICKET CREATE ERROR]', err);
      await interaction.editReply({
        content: `${toSmallCaps('gagal membuat tiket:')} ${err.message || toSmallCaps('terjadi kesalahan')}`
      }).catch(() => {});
      return true;
    }
  }

  if (customId === 'ticket_close') {
    try {
      const ticket = await webDb.getTicketByChannel(channel.id);
      const config = await webDb.getGuildConfig(guild.id);

      const isCreator = ticket && ticket.userId === user.id;
      const isOwner = guild.ownerId === user.id;
      const hasSupportRole = Boolean(config.ticketRoleId && member?.roles?.cache?.has(config.ticketRoleId));
      const hasAdminPerm = Boolean(
        member?.permissions?.has(PermissionFlagsBits.ManageChannels) ||
        member?.permissions?.has(PermissionFlagsBits.Administrator)
      );

      if (!isCreator && !isOwner && !hasSupportRole && !hasAdminPerm) {
        return await interaction.reply({
          content: toSmallCaps('anda tidak memiliki izin untuk menutup tiket ini. hanya pembuat tiket, owner, atau staf yang dapat menutupnya.'),
          flags: MessageFlags.Ephemeral
        });
      }

      await interaction.reply({
        content: `${toSmallCaps('tiket ditutup oleh')} <@${user.id}>. ${toSmallCaps('saluran ini akan dihapus dalam 5 detik...')}`
      });

      await webDb.closeTicket(channel.id, user.id);

      setTimeout(async () => {
        try {
          const chToDelete = guild.channels.cache.get(channel.id) || await guild.channels.fetch(channel.id).catch(() => null);
          if (chToDelete) {
            await chToDelete.delete(`${toSmallCaps('tiket ditutup oleh')} ${user.tag} (${user.id})`);
          }
        } catch (delErr) {
          console.error('[TICKET CLOSE DELETE ERROR]', delErr);
        }
      }, 5000);

      return true;
    } catch (err) {
      console.error('[TICKET CLOSE ERROR]', err);
      await interaction.reply({
        content: `${toSmallCaps('gagal memproses penutupan tiket:')} ${err.message}`,
        flags: MessageFlags.Ephemeral
      }).catch(() => {});
      return true;
    }
  }

  return false;
}

module.exports = {
  setupTicketPanel,
  handleTicketInteraction
};
