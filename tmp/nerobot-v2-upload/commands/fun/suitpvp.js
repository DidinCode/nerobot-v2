const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { suitGames } = require('../../utils/gameState');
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
  name: 'suitpvp',
  aliases: ['suit'],
  description: toSmallCaps('Tantang temanmu atau bot bermain suit'),
  category: 'fun',
  async execute(ctx) {
    if (!ctx.guild) return ctx.reply(toSmallCaps('Fitur Khusus Group!'));

    const userId = ctx.author.id;
    let targetUser = null;

    if (ctx.source === 'message') {
      targetUser = ctx.message.mentions.users.first();
    }

    if (!targetUser) {
      return ctx.reply(toSmallCaps('Siapa yang ingin kamu tantang?\n\nContoh: `!suitpvp @teman` atau `!suitpvp @bot`'));
    }

    const isBot = targetUser.id === ctx.client.user.id;

    if (targetUser.bot && !isBot) {
      return ctx.reply(toSmallCaps('Hanya bisa bermain dengan pemain lain atau dengan bot ini saja!'));
    }
    if (targetUser.id === userId) {
      return ctx.reply(toSmallCaps('Tidak bisa bermain dengan diri sendiri!'));
    }

    const p1InGame = Array.from(suitGames.values()).find(g => g.p1.id === userId || g.p2.id === userId);
    if (p1InGame) return ctx.reply(toSmallCaps('Kamu masih di dalam game suit lain! Selesaikan dulu.'));

    if (!isBot) {
      const p2InGame = Array.from(suitGames.values()).find(g => g.p1.id === targetUser.id || g.p2.id === targetUser.id);
      if (p2InGame) return ctx.reply(toSmallCaps('Orang yang kamu tantang sedang bermain dengan orang lain!'));
    }

    const gameId = 'suit_' + Date.now();
    const botChoices = ['batu', 'gunting', 'kertas'];
    const game = {
      id: gameId,
      p1: ctx.author,
      p2: targetUser,
      p1Choice: null,
      p2Choice: isBot ? botChoices[Math.floor(Math.random() * botChoices.length)] : null,
      channelId: ctx.channel.id
    };

    suitGames.set(gameId, game);

    const confEmojis = config.games?.suit?.emojis || { batu: '✊', gunting: '✌️', kertas: '✋' };
    const isValidEmoji = (e) => e && typeof e === 'string' && /^\d+$/.test(e) && !['123456789012345678', '123456789012345679', '123456789012345680'].includes(e);

    const textEmojis = {
      batu: isValidEmoji(confEmojis.batu) ? `<:x:${confEmojis.batu}>` : confEmojis.batu,
      gunting: isValidEmoji(confEmojis.gunting) ? `<:x:${confEmojis.gunting}>` : confEmojis.gunting,
      kertas: isValidEmoji(confEmojis.kertas) ? `<:x:${confEmojis.kertas}>` : confEmojis.kertas
    };

    const btnBatu = new ButtonBuilder().setCustomId(`suit_batu_${gameId}`).setLabel(toSmallCaps('Batu')).setStyle(ButtonStyle.Primary);
    if (isValidEmoji(confEmojis.batu)) btnBatu.setEmoji(confEmojis.batu);
    else btnBatu.setEmoji('✊');

    const btnGunting = new ButtonBuilder().setCustomId(`suit_gunting_${gameId}`).setLabel(toSmallCaps('Gunting')).setStyle(ButtonStyle.Success);
    if (isValidEmoji(confEmojis.gunting)) btnGunting.setEmoji(confEmojis.gunting);
    else btnGunting.setEmoji('✌️');

    const btnKertas = new ButtonBuilder().setCustomId(`suit_kertas_${gameId}`).setLabel(toSmallCaps('Kertas')).setStyle(ButtonStyle.Danger);
    if (isValidEmoji(confEmojis.kertas)) btnKertas.setEmoji(confEmojis.kertas);
    else btnKertas.setEmoji('✋');

    const row = new ActionRowBuilder().addComponents(btnBatu, btnGunting, btnKertas);

    let failedDM = false;
    try {
      const dm1 = await ctx.author.send({
        content: toSmallCaps(`Kamu menantang ${targetUser.username} di server ${ctx.guild.name}. Pilih jawabanmu:`),
        components: [row]
      });
      game.p1Msg = dm1;
    } catch (e) {
      failedDM = true;
    }

    if (!isBot && !failedDM) {
      try {
        const dm2 = await targetUser.send({
          content: toSmallCaps(`${ctx.author.username} menantangmu bermain Suit PVP di server ${ctx.guild.name}! Pilih jawabanmu:`),
          components: [row]
        });
        game.p2Msg = dm2;
      } catch (e) {
        failedDM = true;
      }
    }

    if (failedDM) {
      suitGames.delete(gameId);
      return ctx.reply(toSmallCaps('Gagal mengirim DM! Pastikan kamu (dan lawanmu) mengizinkan DM dari server ini.'));
    }

    let annMsg;
    const announceText = isBot
      ? toSmallCaps(`⚔️ <@${userId}> menantangku bermain Suit!\n\nSilakan cek DM kamu untuk memilih senjatamu (Batu/Gunting/Kertas). Aku sudah memilih senjataku! Waktu 60 detik.`)
      : toSmallCaps(`⚔️ <@${userId}> menantang <@${targetUser.id}> bermain Suit PVP!\n\nSilakan cek DM masing-masing untuk memilih senjatamu (Batu/Gunting/Kertas). Waktu 60 detik!`);

    if (ctx.source === 'interaction') {
      if (!ctx.interaction.deferred && !ctx.interaction.replied) await ctx.interaction.deferReply();
      annMsg = await ctx.interaction.editReply(announceText);
    } else {
      annMsg = await ctx.send(announceText);
    }

    const filter1 = i => i.user.id === game.p1.id;
    const col1 = game.p1Msg.createMessageComponentCollector({ filter: filter1, time: 60000 });

    let col2 = null;
    if (!isBot) {
      const filter2 = i => i.user.id === game.p2.id;
      col2 = game.p2Msg.createMessageComponentCollector({ filter: filter2, time: 60000 });
    }

    game.timeout = setTimeout(() => {
      const g = suitGames.get(gameId);
      if (g) {
        annMsg.edit(toSmallCaps(`Game Suit antara <@${g.p1.id}> dan <@${g.p2.id}> dibatalkan karena kehabisan waktu!`)).catch(() => {});
        if (g.p1Msg) g.p1Msg.edit({ components: [] }).catch(() => {});
        if (g.p2Msg) g.p2Msg.edit({ components: [] }).catch(() => {});
        suitGames.delete(gameId);
        col1.stop('timeout');
        if (col2) col2.stop('timeout');
      }
    }, 60000);

    const checkWin = async (g) => {
      if (g.p1Choice && g.p2Choice) {
        clearTimeout(g.timeout);
        col1.stop('done');
        if (col2) col2.stop('done');

        let hasil = '';
        if (g.p1Choice === g.p2Choice) {
          hasil = 'SERI!';
        } else if (
          (g.p1Choice === 'batu' && g.p2Choice === 'gunting') ||
          (g.p1Choice === 'gunting' && g.p2Choice === 'kertas') ||
          (g.p1Choice === 'kertas' && g.p2Choice === 'batu')
        ) {
          hasil = `🎉 <@${g.p1.id}> MENANG!`;
        } else {
          hasil = `🎉 <@${g.p2.id}> MENANG!`;
        }

        const finalText = toSmallCaps(`⚔️ **HASIL SUIT** ⚔️\n\n<@${g.p1.id}> memilih: ${textEmojis[g.p1Choice]}\n<@${g.p2.id}> memilih: ${textEmojis[g.p2Choice]}\n\n${hasil}`);
        await annMsg.edit(finalText).catch(() => {});
        suitGames.delete(g.id);
      }
    };

    col1.on('collect', async i => {
      const g = suitGames.get(gameId);
      if (!g) return;
      g.p1Choice = i.customId.split('_')[1];
      const replyMsg = isBot ? toSmallCaps(`Kamu memilih ${g.p1Choice}! Mengkalkulasi hasil...`) : toSmallCaps(`Kamu memilih ${g.p1Choice}! Menunggu lawan...`);
      await i.update({ content: replyMsg, components: [] }).catch(() => {});
      checkWin(g);
    });

    if (col2) {
      col2.on('collect', async i => {
        const g = suitGames.get(gameId);
        if (!g) return;
        g.p2Choice = i.customId.split('_')[1];
        await i.update({ content: toSmallCaps(`Kamu memilih ${g.p2Choice}! Menunggu lawan...`), components: [] }).catch(() => {});
        checkWin(g);
      });
    }
  }
};
