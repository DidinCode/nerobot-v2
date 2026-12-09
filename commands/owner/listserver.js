const { ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const db = require('../../utils/db');

module.exports = {
  name: 'listserver',
  aliases: ['ls'],
  description: 'melihat daftar server dan mengelolanya',
  category: 'owner',
  ownerOnly: true,
  async execute(ctx) {
    const { client, source, interaction } = ctx;

    const guilds = Array.from(client.guilds.cache.values()).slice(0, 25);

    if (guilds.length === 0) {
      return ctx.reply('bot belum bergabung di server manapun.');
    }

    const options = guilds.map(g => ({
      label: g.name.toLowerCase().substring(0, 100),
      description: `id: ${g.id} | member: ${g.memberCount}`,
      value: g.id
    }));

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('select_server')
      .setPlaceholder('pilih server')
      .addOptions(options);

    const row = new ActionRowBuilder().addComponents(selectMenu);

    let targetMsg;
    if (source === 'message') {
      targetMsg = await ctx.reply({
        content: 'berikut adalah daftar server. pilih salah satu untuk mengelola:',
        components: [row]
      });
    } else {
      await ctx.reply({
        content: 'berikut adalah daftar server. pilih salah satu untuk mengelola:',
        components: [row]
      });
      targetMsg = await interaction.fetchReply();
    }

    const collector = targetMsg.createMessageComponentCollector({ time: 60000 });

    collector.on('collect', async (i) => {
      if (i.user.id !== ctx.author.id) {
        return i.reply({ content: 'ini bukan untukmu', flags: 64 });
      }

      if (i.isStringSelectMenu() && i.customId === 'select_server') {
        const guildId = i.values[0];
        const guild = client.guilds.cache.get(guildId);

        if (!guild) {
          return i.update({ content: 'server tidak ditemukan.', components: [] });
        }

        const btnKeluar = new ButtonBuilder()
          .setCustomId(`keluar_${guildId}`)
          .setLabel('keluar')
          .setStyle(ButtonStyle.Danger);

        const btnCabut = new ButtonBuilder()
          .setCustomId(`cabut_${guildId}`)
          .setLabel('cabut akses')
          .setStyle(ButtonStyle.Secondary);

        const btnRow = new ActionRowBuilder().addComponents(btnKeluar, btnCabut);

        await i.update({ content: `server terpilih: ${guild.name.toLowerCase()}\npilih aksi:`, components: [btnRow] });
      }

      if (i.isButton()) {
        const customId = i.customId;
        if (customId.startsWith('keluar_')) {
          const guildId = customId.split('_')[1];
          const guild = client.guilds.cache.get(guildId);
          if (guild) {
            await guild.leave();
            await i.update({ content: 'berhasil keluar dari server tersebut.', components: [] });
          } else {
            await i.update({ content: 'server tidak ditemukan.', components: [] });
          }
        } else if (customId.startsWith('cabut_')) {
          const guildId = customId.split('_')[1];
          db.unverifyGuild(guildId);
          await i.update({ content: 'akses server tersebut berhasil dicabut. mereka harus bayar atau minta gratis lagi untuk akses.', components: [] });
        }
      }
    });

    collector.on('end', () => {
      targetMsg.edit({ components: [] }).catch(() => {});
    });
  }
};
