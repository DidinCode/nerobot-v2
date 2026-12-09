const { PermissionFlagsBits } = require('discord.js');
const webDb = require('../website/db');

const CLEAR_VERIFICATION_PERMISSIONS = {
  ViewChannel: null,
  ReadMessageHistory: null,
  SendMessages: null,
  SendMessagesInThreads: null,
  CreatePublicThreads: null,
  Connect: null,
  Speak: null
};

async function fetchChannelOrNull(guild, channelId) {
  if (!channelId) return null;
  const cachedChannel = guild.channels.cache.get(channelId);
  if (cachedChannel) return cachedChannel;
  try {
    return await guild.channels.fetch(channelId);
  } catch (err) {
    if (err.code === 10003) return null;
    throw err;
  }
}

async function removeVerificationSetup(client) {
  for (const guild of client.guilds.cache.values()) {
    const config = await webDb.getGuildConfig(guild.id).catch(() => null);
    if (!config || !Object.prototype.hasOwnProperty.call(config, 'verifyChannelId')) continue;

    let protectedChannelIds = [];
    try {
      protectedChannelIds = JSON.parse(config.verifyProtectedChannels || '[]');
    } catch (err) {
      console.warn(`[VERIFY CLEANUP] Daftar channel verifikasi di ${guild.id} tidak valid.`);
    }

    const panelChannel = await fetchChannelOrNull(guild, config.verifyChannelId);

    if (panelChannel && config.verifyMessageId && panelChannel.messages) {
      let panelMessage = null;
      try {
        panelMessage = await panelChannel.messages.fetch(config.verifyMessageId);
      } catch (err) {
        if (err.code !== 10008) throw err;
      }
      if (panelMessage) await panelMessage.delete('Fitur verifikasi Nero Bot dihapus').catch(err => {
        throw new Error(`Gagal menghapus panel verifikasi dari ${guild.id}: ${err.message}`);
      });
    }

    const botMember = guild.members.me || await guild.members.fetchMe().catch(() => null);
    if (protectedChannelIds.length && (!botMember || !botMember.permissions.has(PermissionFlagsBits.ManageChannels) && !botMember.permissions.has(PermissionFlagsBits.Administrator))) {
      throw new Error(`Bot tidak punya izin Manage Channels untuk memulihkan channel verifikasi di server ${guild.id}.`);
    }

    for (const channelId of protectedChannelIds) {
      const channel = await fetchChannelOrNull(guild, channelId);
      if (!channel || !channel.permissionOverwrites) continue;

      await channel.permissionOverwrites.edit(guild.roles.everyone.id, { ViewChannel: null }, {
        reason: 'Pemulihan izin setelah fitur verifikasi Nero Bot dihapus'
      });

      if (config.verifyRoleId) {
        await channel.permissionOverwrites.edit(config.verifyRoleId, CLEAR_VERIFICATION_PERMISSIONS, {
          reason: 'Menghapus izin role verifikasi Nero Bot'
        }).catch(() => {});
      }

      for (const overwrite of [...channel.permissionOverwrites.cache.values()]) {
        if (overwrite.type !== 1) continue;
        await channel.permissionOverwrites.edit(overwrite.id, CLEAR_VERIFICATION_PERMISSIONS, {
          type: overwrite.type,
          reason: 'Menghapus izin anggota dari fitur verifikasi Nero Bot'
        });
      }
    }

    await webDb.saveGuildConfig(guild.id, {
      verifyEnabled: 0,
      verifyChannelId: '',
      verifyChannelName: '',
      verifyRoleId: '',
      verifyProtectedChannels: '[]',
      verifyTitle: '',
      verifyMessage: '',
      verifyMessageId: ''
    });
    console.log(`[VERIFY CLEANUP] Konfigurasi verifikasi di server ${guild.id} sudah dibersihkan.`);
  }

  await webDb.removeLegacyVerificationSettings();
}

module.exports = { removeVerificationSetup };
