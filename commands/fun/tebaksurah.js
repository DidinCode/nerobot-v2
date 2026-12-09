const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const config = require('../../config');

function toSmallCaps(text) {
  const chars = {
    'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ', 'j': 'ᴊ',
    'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ', 's': 's', 't': 'ᴛ',
    'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ',
    'A': 'ᴀ', 'B': 'ʙ', 'C': 'ᴄ', 'D': 'ᴅ', 'E': 'ᴇ', 'F': 'ꜰ', 'G': 'ɢ', 'H': 'ʜ', 'I': 'ɪ', 'J': 'ᴊ',
    'K': 'ᴋ', 'L': 'ʟ', 'M': 'ᴍ', 'N': 'ɴ', 'O': 'ᴏ', 'P': 'ᴘ', 'Q': 'ǫ', 'R': 'ʀ', 'S': 's', 'T': 'ᴛ',
    'U': 'ᴜ', 'V': 'ᴠ', 'W': 'ᴡ', 'X': 'x', 'Y': 'ʏ', 'Z': 'ᴢ'
  };
  return text.split('').map(c => chars[c] || c).join('');
}

module.exports = {
  name: 'tebaksurah',
  aliases: ['ts', 'surah'],
  description: toSmallCaps('Main game tebak surah dari audio'),
  category: 'fun',
  emoji: '🎧',
  async execute(ctx) {
    if (ctx.source === 'interaction' && !(ctx.interaction.replied || ctx.interaction.deferred)) {
      await ctx.interaction.deferReply();
    }

    const apiUrl = 'https://api.siputzx.my.id/api/games/surah';

    let gameData;
    try {
      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error('API Error');
      const json = await response.json();
      if (!json.status || !json.data) throw new Error('Invalid Data');
      gameData = json.data;
    } catch (err) {
      console.error('[NERO] Error fetch tebaksurah:', err);
      const errMsg = toSmallCaps('ɢᴀɢᴀʟ ᴍᴇɴɢᴀᴍʙɪʟ ᴅᴀᴛᴀ ɢᴀᴍᴇ. ᴄᴏʙᴀ ʟᴀɢɪ ɴᴀɴᴛɪ.');
      return ctx.source === 'interaction' ? ctx.interaction.editReply(errMsg) : ctx.reply(errMsg);
    }

    const audioUrl = gameData.audio;
    const jawaban = gameData.surah.englishName;
    const clueText = gameData.text;
    const TIME_LIMIT = 60000;

    const isValidEmoji = (e) => e && typeof e === 'string' && /^\d+$/.test(e) && !['123456789012345678', '123456789012345679', '123456789012345680'].includes(e);

    const jawabBtn = new ButtonBuilder()
      .setCustomId('jawab_btn')
      .setLabel(toSmallCaps('Jawab'))
      .setStyle(ButtonStyle.Success);
    if (isValidEmoji(config.games?.emojis?.jawab)) jawabBtn.setEmoji(config.games.emojis.jawab);

    const clueBtn = new ButtonBuilder()
      .setCustomId('clue_btn')
      .setLabel(toSmallCaps('Clue'))
      .setStyle(ButtonStyle.Primary);
    if (isValidEmoji(config.games?.emojis?.clue)) clueBtn.setEmoji(config.games.emojis.clue);

    const closeBtn = new ButtonBuilder()
      .setCustomId('close_btn')
      .setLabel(toSmallCaps('Nyerah'))
      .setStyle(ButtonStyle.Danger);
    if (isValidEmoji(config.games?.emojis?.nyerah)) closeBtn.setEmoji(config.games.emojis.nyerah);

    const row = new ActionRowBuilder().addComponents(jawabBtn, clueBtn, closeBtn);

    let gameText = toSmallCaps(`🎧 **Tebak Surah!**\n\nDengarkan audio di atas dan tebak dari Surah apa ayat tersebut!\n\nWaktu kamu 60 detik.\nKlik tombol **Jawab** untuk mengisi jawabanmu!`);

    let gameMsg;
    const payload = { content: gameText, files: [audioUrl], components: [row] };
    if (ctx.source === 'interaction') {
      gameMsg = await ctx.interaction.editReply(payload);
    } else {
      gameMsg = await ctx.reply(payload);
    }

    const collector = gameMsg.createMessageComponentCollector({ time: TIME_LIMIT });

    const stopGame = async (reason, winner = null) => {
      collector.stop();

      const disabledRow = new ActionRowBuilder().addComponents(
        ButtonBuilder.from(jawabBtn).setDisabled(true),
        ButtonBuilder.from(clueBtn).setDisabled(true),
        ButtonBuilder.from(closeBtn).setDisabled(true)
      );

      let resultText = '';
      if (reason === 'answered') {
        resultText = toSmallCaps(`🎉 **Selamat!** <@${winner.id}> menjawab dengan benar!\nJawaban: **${jawaban}**`);
      } else if (reason === 'surrender') {
        resultText = toSmallCaps(`🏳️ Kamu menyerah.\nJawaban yang benar: **${jawaban}**`);
      } else {
        resultText = toSmallCaps(`⏰ Waktu habis!\nJawaban yang benar: **${jawaban}**`);
      }

      await gameMsg.edit({ content: resultText, components: [disabledRow] }).catch(() => {});
    };

    collector.on('collect', async (interaction) => {
      if (interaction.user.id !== ctx.author.id) {
        return interaction.reply({
          content: toSmallCaps('hanya pemain yang bisa menekan tombol ini!'),
          flags: MessageFlags.Ephemeral
        });
      }

      if (interaction.customId === 'clue_btn') {
        gameText = toSmallCaps(`🎧 **Tebak Surah!**\n\nDengarkan audio di atas dan tebak dari Surah apa ayat tersebut!\n\nWaktu kamu 60 detik.\nKlik tombol **Jawab** untuk mengisi jawabanmu!\n\n💡 **Clue Teks Ayat:** ${clueText}`);
        await interaction.update({ content: gameText });
      } else if (interaction.customId === 'close_btn') {
        await interaction.deferUpdate();
        stopGame('surrender');
      } else if (interaction.customId === 'jawab_btn') {
        const { ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
        const modal = new ModalBuilder()
          .setCustomId('answer_modal')
          .setTitle(toSmallCaps('Jawab Tebak Surah'));

        const answerInput = new TextInputBuilder()
          .setCustomId('answer_input')
          .setLabel(toSmallCaps('Nama Surah (misal: Al-Fatihah)'))
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        const firstActionRow = new ActionRowBuilder().addComponents(answerInput);
        modal.addComponents(firstActionRow);

        await interaction.showModal(modal);

        try {
          const modalSubmit = await interaction.awaitModalSubmit({
            filter: (i) => i.customId === 'answer_modal' && i.user.id === ctx.author.id,
            time: TIME_LIMIT
          });

          const userAnswer = modalSubmit.fields.getTextInputValue('answer_input');
          const cleanUserAnswer = userAnswer.toLowerCase().replace(/[^a-z0-9]/g, '');
          const cleanJawaban = jawaban.toLowerCase().replace(/[^a-z0-9]/g, '');

          if (cleanUserAnswer === cleanJawaban) {
            collector.stop();
            const disabledRow = new ActionRowBuilder().addComponents(
              ButtonBuilder.from(jawabBtn).setDisabled(true),
              ButtonBuilder.from(clueBtn).setDisabled(true),
              ButtonBuilder.from(closeBtn).setDisabled(true)
            );
            const resultText = toSmallCaps(`🎉 **Selamat!** <@${modalSubmit.user.id}> menjawab dengan benar!\nJawaban: **${jawaban}**`);
            await modalSubmit.update({ content: resultText, components: [disabledRow] }).catch(() => {});
          } else {
            gameText = toSmallCaps(`🎧 **Tebak Surah!**\n\nDengarkan audio di atas dan tebak dari Surah apa ayat tersebut!\n\nWaktu kamu 60 detik.\nKlik tombol **Jawab** untuk mengisi jawabanmu!\n\n❌ Jawaban **${userAnswer}** masih salah! Coba lagi!`);
            await modalSubmit.update({ content: gameText }).catch(() => {});
          }
        } catch (err) {}
      }
    });

    collector.on('end', (collected, reason) => {
      if (reason === 'time') {
        stopGame('timeout');
      }
    });
  }
};
