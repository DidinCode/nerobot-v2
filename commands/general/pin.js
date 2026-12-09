const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const axios = require('axios');
const config = require('../../config');

function toSmallCaps(str) {
  if (!str) return '';
  const map = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ',
    'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ',
    's': 's', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ꜰ', 'G': 'ɢ', 'H': 'ʜ', 'I': 'ɪ',
    'J': 'ᴊ', 'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ', 'Q': 'ǫ', 'R': 'ʀ',
    'S': 's', 'T': 'ᴛ', 'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x', 'Y': 'ʏ', 'Z': 'ᴢ'
  };
  return str.split('').map(c => map[c] || c).join('');
}

module.exports = {
  name: 'pin',
  aliases: ['pinterest'],
  description: 'Mencari gambar dari Pinterest',
  usage: 'pin search <query> / pin <query>',
  emoji: '📌',
  category: 'general',
  async execute(ctx) {
    let args = ctx.args;
    if (args[0] && args[0].toLowerCase() === 'search') {
      args = args.slice(1);
    }

    const query = args.join(' ');
    if (!query) {
      return ctx.reply('❌ | ' + toSmallCaps('Tolong berikan kata kunci pencarian.'));
    }

    const apiConfig = config.api || {};
    const baseUrl = apiConfig.baseUrl || 'https://api.beraknew.web.id';
    const apiKey = apiConfig.apiKey || 'zar_7e654634ac8c43f6aa655045dddd4774';
    const endpoint = `${baseUrl}/api/search/pin`;

    let waitMsg = await ctx.reply('⏳ | ' + toSmallCaps('Mencari gambar...'));

    try {
      const response = await axios.get(endpoint, {
        params: {
          apikey: apiKey,
          q: query,
          limit: 15
        },
        timeout: 15000
      }).catch(() => null);

      if (!response) {
        return waitMsg.edit('❌ | ' + toSmallCaps('Gagal menghubungi server API.'));
      }

      const data = response.data;
      if (!data || data.status === false || !data.result || !data.result.results || data.result.results.length === 0) {
        return waitMsg.edit('❌ | ' + toSmallCaps('Gambar tidak ditemukan.'));
      }

      const results = data.result.results;
      let currentPage = 0;
      const totalPages = results.length;

      const generateEmbed = (page) => {
        const item = results[page];

        const spacer = '\u2800'.repeat(25);
        const rawTitle = item.title ? toSmallCaps(item.title.substring(0, 150)) : toSmallCaps('Pinterest Image');

        const embed = new EmbedBuilder()
          .setColor(config.bot?.color || 0xE60023)
          .setTitle(rawTitle + spacer)
          .setURL(item.pinUrl || item.image)
          .setAuthor({ name: toSmallCaps(item.fullName || item.username || 'Pinterest'), iconURL: 'https://i.pinimg.com/originals/d3/d1/75/d3d175e560ae133f1ed5cd4ec173751a.png' })
          .setImage(item.image)
          .setFooter({ text: `Page ${page + 1} of ${totalPages} • ${toSmallCaps('Cari')}: ${query}` });

        return embed;
      };

      const generateComponents = (page) => {
        const row = new ActionRowBuilder();

        const selectMenu = new StringSelectMenuBuilder()
          .setCustomId('pin_menu')
          .setPlaceholder(toSmallCaps('Pilih Aksi'))
          .addOptions(
            new StringSelectMenuOptionBuilder()
              .setLabel(toSmallCaps('BACK'))
              .setValue('pin_prev')
              .setDescription(toSmallCaps('Ke gambar sebelumnya'))
              .setEmoji('⬅️'),
            new StringSelectMenuOptionBuilder()
              .setLabel(toSmallCaps('NEXT'))
              .setValue('pin_next')
              .setDescription(toSmallCaps('Ke gambar berikutnya'))
              .setEmoji('➡️'),
            new StringSelectMenuOptionBuilder()
              .setLabel(toSmallCaps('CLOSE'))
              .setValue('pin_close')
              .setDescription(toSmallCaps('Tutup pencarian ini'))
              .setEmoji('❌')
          );

        row.addComponents(selectMenu);
        return row;
      };

      await waitMsg.edit({
        content: '',
        embeds: [generateEmbed(currentPage)],
        components: [generateComponents(currentPage)]
      });

      const collector = waitMsg.createMessageComponentCollector({ time: 300000 });

      collector.on('collect', async (i) => {
        if (i.user.id !== ctx.author.id) {
          return i.reply({ content: '❌ | ' + toSmallCaps('Kamu tidak bisa menggunakan tombol ini.'), ephemeral: true });
        }

        const selected = i.isStringSelectMenu() ? i.values[0] : i.customId;

        if (selected === 'pin_prev') {
          if (currentPage > 0) currentPage--;
        } else if (selected === 'pin_next') {
          if (currentPage < totalPages - 1) currentPage++;
        } else if (selected === 'pin_close') {
          return waitMsg.delete().catch(() => {});
        }

        await i.update({
          embeds: [generateEmbed(currentPage)],
          components: [generateComponents(currentPage)]
        }).catch(() => {});
      });

      collector.on('end', () => {
        const disabledRow = new ActionRowBuilder();

        const disabledMenu = new StringSelectMenuBuilder()
          .setCustomId('pin_menu')
          .setPlaceholder(toSmallCaps('Pilih Aksi'))
          .setDisabled(true)
          .addOptions(
            new StringSelectMenuOptionBuilder()
              .setLabel(toSmallCaps('BACK'))
              .setValue('pin_prev')
              .setEmoji('⬅️'),
            new StringSelectMenuOptionBuilder()
              .setLabel(toSmallCaps('NEXT'))
              .setValue('pin_next')
              .setEmoji('➡️'),
            new StringSelectMenuOptionBuilder()
              .setLabel(toSmallCaps('CLOSE'))
              .setValue('pin_close')
              .setEmoji('❌')
          );

        disabledRow.addComponents(disabledMenu);
        waitMsg.edit({ components: [disabledRow] }).catch(() => {});
      });

    } catch (err) {
      console.error(err);
      if (waitMsg && waitMsg.edit) {
        await waitMsg.edit('❌ | ' + toSmallCaps('Terjadi kesalahan saat mencari gambar.'));
      }
    }
  }
};
