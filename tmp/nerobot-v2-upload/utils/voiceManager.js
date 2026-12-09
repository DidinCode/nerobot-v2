const {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionsBitField
} = require('discord.js');
const fs = require('fs');
const path = require('path');

function buildVoicePanel(client, member, voiceChannel) {
  const cfg = client.config.penjaga || client.config.joinToCreate || {};
  const emojis = cfg.emojis || {};
  const getEmoji = (key) => emojis[key] ? { id: emojis[key] } : null;

  let thumbUrl = client.user.displayAvatarURL();
  const files = [];

  if (cfg.thumbnail) {
    const thumbPath = path.join(__dirname, '../assets', cfg.thumbnail);
    if (fs.existsSync(thumbPath)) {
      const { AttachmentBuilder } = require('discord.js');
      const attachment = new AttachmentBuilder(thumbPath, { name: cfg.thumbnail });
      files.push(attachment);
      thumbUrl = `attachment://${cfg.thumbnail}`;
    }
  }

  const channelName = voiceChannel ? voiceChannel.name : 'Voice Channel';

  const embed = new EmbedBuilder()
    .setTitle('ᴘᴀɴᴇʟ ᴘᴇɴᴊᴀɢᴀ ᴠᴏɪᴄᴇ ᴄʜᴀɴɴᴇʟ')
    .setDescription(
      `ʜᴀʟᴏ <@${member.id}>!\nᴄʜᴀɴɴᴇʟ: **${channelName}**\n\nɢᴜɴᴀᴋᴀɴ ᴅʀᴏᴘᴅᴏᴡɴ ᴍᴇɴᴜ ᴅɪ ʙᴀᴡᴀʜ ᴜɴᴛᴜᴋ ᴍᴇɴɢᴏɴᴛʀᴏʟ ᴠᴏɪᴄᴇ ᴄʜᴀɴɴᴇʟ ᴋᴀᴍᴜ:\n\n` +
      `• **ɴᴀᴍᴇ** : ᴜʙᴀʜ ɴᴀᴍᴀ ᴠᴏɪᴄᴇ ᴄʜᴀɴɴᴇʟ\n` +
      `• **ꜱᴛᴀᴛᴜꜱ** : ᴜʙᴀʜ ᴠᴏɪᴄᴇ ꜱᴛᴀᴛᴜꜱ / ᴛᴏᴘɪᴋ\n` +
      `• **ʟᴏᴄᴋ** : ᴋᴜɴᴄɪ ᴄʜᴀɴɴᴇʟ ᴀɢᴀʀ ᴜꜱᴇʀ ʟᴀɪɴ ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴍᴀꜱᴜᴋ\n` +
      `• **ᴜɴʟᴏᴄᴋ** : ʙᴜᴋᴀ ᴋᴇᴍʙᴀʟɪ ᴀᴋꜱᴇꜱ ᴄʜᴀɴɴᴇʟ ᴜɴᴛᴜᴋ ꜱᴇᴍᴜᴀ ᴏʀᴀɴɢ\n` +
      `• **ᴋɪᴄᴋ** : ᴜꜱɪʀ ᴜꜱᴇʀ ᴛᴇʀᴛᴇɴᴛᴜ ᴋᴇʟᴜᴀʀ ᴅᴀʀɪ ᴄʜᴀɴɴᴇʟ ɪɴɪ\n` +
      `• **ʙᴀɴ** : ʙʟᴏᴋɪʀ ᴜꜱᴇʀ ᴀɢᴀʀ ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴊᴏɪɴ ᴅᴀɴ ᴛɪᴅᴀᴋ ʙɪꜱᴀ ᴍᴇʟɪʜᴀᴛ ᴄʜᴀɴɴᴇʟ ɪɴɪ\n` +
      `• **ᴜɴʙᴀɴ** : ʙᴜᴋᴀ ʙʟᴏᴋɪʀ ᴜꜱᴇʀ ʏᴀɴɢ ᴘᴇʀɴᴀʜ ᴅɪ-ʙᴀɴ`
    )
    .setColor(client.config.bot.color || 0x5865f2)
    .setThumbnail(thumbUrl);

  const row = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('voice_manager_settings')
      .setPlaceholder('ᴘɪʟɪʜ ᴘᴇɴɢᴀᴛᴜʀᴀɴ ᴠᴏɪᴄᴇ ᴄʜᴀɴɴᴇʟ...')
      .addOptions([
        { label: 'ɴᴀᴍᴇ', description: 'ᴜʙᴀʜ ɴᴀᴍᴀ ᴄʜᴀɴɴᴇʟ ᴋᴀᴍᴜ', value: 'vm_name', emoji: getEmoji('name') },
        { label: 'ꜱᴛᴀᴛᴜꜱ', description: 'ᴜʙᴀʜ ꜱᴛᴀᴛᴜꜱ/ᴀᴋᴛɪᴠɪᴛᴀꜱ ᴄʜᴀɴɴᴇʟ', value: 'vm_status', emoji: getEmoji('status') },
        { label: 'ʟᴏᴄᴋ', description: 'ᴋᴜɴᴄɪ ᴠᴏɪᴄᴇ ᴄʜᴀɴɴᴇʟ', value: 'vm_lock', emoji: getEmoji('lock') },
        { label: 'ᴜɴʟᴏᴄᴋ', description: 'ʙᴜᴋᴀ ᴋᴇᴍʙᴀʟɪ ᴠᴏɪᴄᴇ ᴄʜᴀɴɴᴇʟ', value: 'vm_unlock', emoji: getEmoji('unlock') },
        { label: 'ᴋɪᴄᴋ', description: 'ᴋɪᴄᴋ ᴜꜱᴇʀ ᴅᴀʀɪ ᴄʜᴀɴɴᴇʟ ɪɴɪ', value: 'vm_kick', emoji: getEmoji('kick') },
        { label: 'ʙᴀɴ', description: 'ʙᴀɴ ᴜꜱᴇʀ ᴅᴀʀɪ ᴄʜᴀɴɴᴇʟ ɪɴɪ', value: 'vm_ban', emoji: getEmoji('ban') },
        { label: 'ᴜɴʙᴀɴ', description: 'ᴜɴʙᴀɴ ᴜꜱᴇʀ ʏᴀɴɢ ᴅɪʙʟᴏᴋɪʀ', value: 'vm_unban', emoji: getEmoji('unban') },
      ])
  );

  return { embeds: [embed], components: [row], files };
}

module.exports = {
  buildVoicePanel,
  init(client) {
    const paymentHandler = require('./paymentHandler');
    client.on('interactionCreate', async (interaction) => {
      if (!interaction.isStringSelectMenu() && !interaction.isModalSubmit() && !interaction.isUserSelectMenu()) return;

      try {
        if (await paymentHandler.handleInteraction(client, interaction)) return;
      } catch (e) {
        console.error('[voiceManager] paymentHandler error:', e);
      }

      if (interaction.isStringSelectMenu() && interaction.customId.startsWith('vm_select_unban_')) {
        const channelId = interaction.customId.split('_').pop();
        const memberVoice = interaction.member?.voice?.channel;
        if (!memberVoice || memberVoice.id !== channelId) {
          return interaction.reply({ content: 'Kamu harus berada di dalam voice channel tersebut!', flags: 64 });
        }
        const userId = interaction.values[0];
        const channel = interaction.guild.channels.cache.get(channelId);
        if (channel) {
          await channel.permissionOverwrites.edit(userId, { Connect: null, ViewChannel: null });
        }
        return interaction.update({ content: `✅ Berhasil unban <@${userId}> dari voice channel.`, components: [] });
      }

      if (interaction.isUserSelectMenu() && (interaction.customId.startsWith('vm_select_kick_') || interaction.customId.startsWith('vm_select_ban_'))) {
        const channelId = interaction.customId.split('_').pop();
        const memberVoice = interaction.member?.voice?.channel;
        if (!memberVoice || memberVoice.id !== channelId) {
          return interaction.reply({ content: 'Kamu harus berada di dalam voice channel tersebut!', flags: 64 });
        }

        const userId = interaction.values[0];
        const isBan = interaction.customId.startsWith('vm_select_ban_');
        const channel = interaction.guild.channels.cache.get(channelId);

        if (!channel) return interaction.update({ content: 'Channel tidak ditemukan!', components: [] });

        if (userId === interaction.user.id) {
          return interaction.update({ content: 'Kamu tidak bisa kick/ban dirimu sendiri!', components: [] });
        }

        if (isBan) {
          await channel.permissionOverwrites.edit(userId, { Connect: false, ViewChannel: false });
          const targetMember = await interaction.guild.members.fetch(userId).catch(() => null);
          if (targetMember && targetMember.voice && targetMember.voice.channelId === channelId) {
            await targetMember.voice.disconnect().catch(() => {});
          }
          return interaction.update({ content: `🚫 Berhasil membanned <@${userId}> dari voice channel.`, components: [] });
        } else {
          const targetMember = await interaction.guild.members.fetch(userId).catch(() => null);
          if (targetMember && targetMember.voice && targetMember.voice.channelId === channelId) {
            await targetMember.voice.disconnect().catch(() => {});
            return interaction.update({ content: `👢 Berhasil kick <@${userId}> dari voice channel.`, components: [] });
          }
          return interaction.update({ content: `User <@${userId}> tidak ada di dalam channel ini.`, components: [] });
        }
      }

      if (interaction.isStringSelectMenu() && interaction.customId === 'voice_manager_settings') {
        const channel = interaction.member?.voice?.channel;

        if (interaction.message) {
          interaction.message.edit({ components: interaction.message.components }).catch(() => ({}));
        }

        if (!channel) {
          return interaction.reply({ content: 'Kamu harus berada di dalam voice channel untuk mengubah pengaturannya!', flags: 64 });
        }

        const channelId = channel.id;
        const value = interaction.values[0];

        if (value === 'vm_name') {
          const modal = new ModalBuilder().setCustomId(`vm_modal_name_${channelId}`).setTitle('Ubah Nama Channel');
          const input = new TextInputBuilder()
            .setCustomId('vm_input_name')
            .setLabel('Nama Baru Channel Voice')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);
          modal.addComponents(new ActionRowBuilder().addComponents(input));
          return interaction.showModal(modal);
        }

        if (value === 'vm_status') {
          const modal = new ModalBuilder().setCustomId(`vm_modal_status_${channelId}`).setTitle('Ubah Voice Status');
          const input = new TextInputBuilder()
            .setCustomId('vm_input_status')
            .setLabel('Status / Topik Channel')
            .setStyle(TextInputStyle.Short)
            .setRequired(false);
          modal.addComponents(new ActionRowBuilder().addComponents(input));
          return interaction.showModal(modal);
        }

        if (value === 'vm_lock') {
          await channel.permissionOverwrites.edit(channel.guild.roles.everyone.id, { Connect: false });
          return interaction.reply({ content: '🔒 Voice channel berhasil di-lock!', flags: 64 });
        }

        if (value === 'vm_unlock') {
          await channel.permissionOverwrites.edit(channel.guild.roles.everyone.id, { Connect: null });
          return interaction.reply({ content: '🔓 Voice channel berhasil di-unlock!', flags: 64 });
        }

        if (value === 'vm_ban' || value === 'vm_kick') {
          const isBan = value === 'vm_ban';
          const { UserSelectMenuBuilder } = require('discord.js');

          const row = new ActionRowBuilder().addComponents(
            new UserSelectMenuBuilder()
              .setCustomId(`vm_select_${isBan ? 'ban' : 'kick'}_${channelId}`)
              .setPlaceholder(isBan ? 'Pilih user untuk diban' : 'Pilih user untuk dikick')
          );
          return interaction.reply({
            content: isBan ? 'Siapa yang ingin kamu ban dari channel ini?' : 'Siapa yang ingin kamu kick dari channel ini?',
            components: [row],
            flags: 64
          });
        }

        if (value === 'vm_unban') {
          const overwrites = channel.permissionOverwrites.cache.filter(o => o.type === 1 && o.deny.has(PermissionsBitField.Flags.Connect));

          if (overwrites.size === 0) {
            return interaction.reply({ content: 'Belum ada user yang di-ban dari channel ini!', flags: 64 });
          }

          const options = [];
          for (const [id] of overwrites) {
            const m = await interaction.guild.members.fetch(id).catch(() => null);
            options.push({
              label: m ? m.user.username : `User ID: ${id}`,
              description: `ID: ${id}`,
              value: id
            });
            if (options.length >= 25) break;
          }

          const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
              .setCustomId(`vm_select_unban_${channelId}`)
              .setPlaceholder('Pilih user yang ingin di-unban')
              .addOptions(options)
          );

          return interaction.reply({ content: 'Pilih user yang ingin kamu unban:', components: [row], flags: 64 });
        }
      }

      if (interaction.isModalSubmit()) {
        const customId = interaction.customId;
        if (!customId.startsWith('vm_modal_')) return;

        const parts = customId.split('_');
        const channelId = parts[parts.length - 1];

        const channel = interaction.guild.channels.cache.get(channelId);
        if (!channel) return interaction.reply({ content: 'Channel tidak ditemukan!', flags: 64 });

        try {
          if (customId.startsWith('vm_modal_name')) {
            const newName = interaction.fields.getTextInputValue('vm_input_name');
            await channel.setName(newName);
            return interaction.reply({ content: `✅ Nama voice channel berhasil diubah menjadi **${newName}**`, flags: 64 });
          }

          if (customId.startsWith('vm_modal_status')) {
            const statusText = interaction.fields.getTextInputValue('vm_input_status');
            try {
              await interaction.client.rest.put(`/channels/${channelId}/voice-status`, { body: { status: statusText } });
              return interaction.reply({ content: `✅ Status voice channel diubah menjadi **${statusText || '(kosong)'}**`, flags: 64 });
            } catch {
              return interaction.reply({ content: '⚠️ Bot tidak memiliki izin mengubah voice status channel ini.', flags: 64 });
            }
          }
        } catch (err) {
          console.error('[PENJAGA] Modal Error:', err);
          return interaction.reply({ content: '⚠️ Terjadi kesalahan saat menyimpan perubahan.', flags: 64 });
        }
      }
    });
  }
};
