const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const { tttGames } = require('../../utils/gameState');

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

function checkWinner(board) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (!board.includes(null)) return 'TIE';
  return null;
}

function getBestMove(board, turn) {
  const empty = [];
  board.forEach((v, i) => { if (!v) empty.push(i); });
  if (empty.length === 0) return -1;

  for (let i = 0; i < empty.length; i++) {
    const idx = empty[i];
    board[idx] = turn;
    if (checkWinner(board) === turn) {
      board[idx] = null;
      return idx;
    }
    board[idx] = null;
  }

  const opp = turn === 'X' ? 'O' : 'X';
  for (let i = 0; i < empty.length; i++) {
    const idx = empty[i];
    board[idx] = opp;
    if (checkWinner(board) === opp) {
      board[idx] = null;
      return idx;
    }
    board[idx] = null;
  }

  return empty[Math.floor(Math.random() * empty.length)];
}

function renderBoard(board) {
  const rows = [];
  for (let i = 0; i < 3; i++) {
    const row = new ActionRowBuilder();
    for (let j = 0; j < 3; j++) {
      const idx = i * 3 + j;
      const val = board[idx];
      const btn = new ButtonBuilder()
        .setCustomId(`ttc_${idx}`)
        .setStyle(val === 'X' ? ButtonStyle.Danger : (val === 'O' ? ButtonStyle.Primary : ButtonStyle.Secondary))
        .setDisabled(val !== null);

      if (val === 'X') btn.setLabel('❌');
      else if (val === 'O') btn.setLabel('⭕');
      else btn.setLabel('—');

      row.addComponents(btn);
    }
    rows.push(row);
  }
  return rows;
}

module.exports = {
  name: 'ttc',
  aliases: ['tictactoe', 'ttt'],
  description: toSmallCaps('Main game Tic Tac Toe'),
  category: 'fun',
  async execute(ctx) {
    if (!ctx.guild) return ctx.reply(toSmallCaps('Fitur Khusus Group!'));

    const userId = ctx.author.id;
    let targetUser = null;

    if (ctx.source === 'message') {
      targetUser = ctx.message.mentions.users.first();
    }

    const isBot = targetUser && targetUser.id === ctx.client.user.id;

    if (targetUser && targetUser.bot && !isBot) {
      return ctx.reply(toSmallCaps('Hanya bisa bermain dengan pemain lain atau dengan bot ini saja!'));
    }

    const activeGame = Array.from(tttGames.values()).find(
      g => g.playerX === userId || (g.playerO === userId && g.state === 'PLAYING')
    );

    if (activeGame) {
      return ctx.reply(toSmallCaps('Kamu masih di dalam game Tic Tac Toe!'));
    }

    if (isBot) {
      const gameId = 'ttc_' + Date.now();

      const game = {
        id: gameId,
        playerX: userId,
        playerO: targetUser.id,
        state: 'PLAYING',
        board: Array(9).fill(null),
        turn: 'X',
        channelId: ctx.channel.id,
        isBotMatch: true
      };

      tttGames.set(gameId, game);

      const gameText = toSmallCaps(`🎮 **Tic Tac Toe**\n\n❌ <@${game.playerX}>\n⭕ <@${game.playerO}>\n\nGiliran: ❌ <@${game.playerX}>`);

      let msg;
      if (ctx.source === 'interaction') {
        if (!ctx.interaction.deferred && !ctx.interaction.replied) await ctx.interaction.deferReply();
        msg = await ctx.interaction.editReply({ content: gameText, components: renderBoard(game.board) });
      } else {
        msg = await ctx.send({ content: gameText, components: renderBoard(game.board) });
      }

      game.messageId = msg.id;
      game.msgObj = msg;

      const collector = msg.createMessageComponentCollector({ time: 5 * 60000 });
      game.collector = collector;

      collector.on('collect', async (i) => {
        const g = tttGames.get(gameId);
        if (!g) return;

        if (i.user.id !== g.playerX) {
          return i.reply({ content: toSmallCaps('Kamu bukan pemain di game ini!'), flags: MessageFlags.Ephemeral });
        }

        if (g.turn !== 'X') {
          return i.reply({ content: toSmallCaps('Bukan giliran kamu!'), flags: MessageFlags.Ephemeral });
        }

        const cellIdx = parseInt(i.customId.split('_')[1]);
        if (g.board[cellIdx] !== null) {
           return i.reply({ content: toSmallCaps('Kotak ini sudah terisi!'), flags: MessageFlags.Ephemeral });
        }

        g.board[cellIdx] = 'X';

        let winner = checkWinner(g.board);
        if (winner) {
          return handleEnd(g, i, winner);
        }

        g.turn = 'O';
        const updateText1 = toSmallCaps(`🎮 **Tic Tac Toe**\n\n❌ <@${g.playerX}>\n⭕ <@${g.playerO}>\n\nGiliran: ⭕ <@${g.playerO}> (Berpikir...)`);
        await i.update({ content: updateText1, components: renderBoard(g.board) }).catch(()=>{});

        setTimeout(async () => {
          const g2 = tttGames.get(gameId);
          if (!g2) return;

          const bestIdx = getBestMove(g2.board, 'O');
          if (bestIdx !== -1) {
            g2.board[bestIdx] = 'O';
          }

          winner = checkWinner(g2.board);
          if (winner) {
            return handleEnd(g2, null, winner, msg);
          }

          g2.turn = 'X';
          const updateText2 = toSmallCaps(`🎮 **Tic Tac Toe**\n\n❌ <@${g2.playerX}>\n⭕ <@${g2.playerO}>\n\nGiliran: ❌ <@${g2.playerX}>`);
          await msg.edit({ content: updateText2, components: renderBoard(g2.board) }).catch(()=>{});
        }, 1000);
      });

      collector.on('end', (collected, reason) => {
         if (reason === 'time') {
            const g = tttGames.get(gameId);
            if (g) {
               tttGames.delete(g.id);
               if (g.msgObj) {
                  g.msgObj.edit({ content: toSmallCaps('Waktu permainan habis! Game Tic Tac Toe dibatalkan.'), components: [] }).catch(()=>({}));
               }
            }
         }
      });

      return;
    }

    const waitingRoom = Array.from(tttGames.values()).find(g => g.state === 'WAITING' && g.playerX !== userId);

    if (waitingRoom && !targetUser) {
      waitingRoom.playerO = userId;
      waitingRoom.state = 'PLAYING';

      const gameText = toSmallCaps(`🎮 **Tic Tac Toe**\n\n❌ <@${waitingRoom.playerX}>\n⭕ <@${waitingRoom.playerO}>\n\nGiliran: ❌ <@${waitingRoom.playerX}>`);

      let msg;
      if (ctx.source === 'interaction') {
        if (!ctx.interaction.deferred && !ctx.interaction.replied) await ctx.interaction.deferReply();
        msg = await ctx.interaction.editReply({ content: gameText, components: renderBoard(waitingRoom.board) });
      } else {
        msg = await ctx.send({ content: gameText, components: renderBoard(waitingRoom.board) });
      }

      waitingRoom.messageId = msg.id;
      waitingRoom.channelId = msg.channel.id;
      waitingRoom.msgObj = msg;

      if (waitingRoom.waitingMsg) {
        waitingRoom.waitingMsg.delete().catch(() => {});
      }

      const collector = msg.createMessageComponentCollector({ time: 5 * 60000 });
      waitingRoom.collector = collector;

      collector.on('collect', async (i) => {
        const game = tttGames.get(waitingRoom.id);
        if (!game) return;

        if (i.user.id !== game.playerX && i.user.id !== game.playerO) {
          return i.reply({ content: toSmallCaps('Kamu bukan pemain di game ini!'), flags: MessageFlags.Ephemeral });
        }

        const isTurnX = game.turn === 'X';
        const currentMover = isTurnX ? game.playerX : game.playerO;

        if (i.user.id !== currentMover) {
          return i.reply({ content: toSmallCaps('Bukan giliran kamu!'), flags: MessageFlags.Ephemeral });
        }

        const cellIdx = parseInt(i.customId.split('_')[1]);
        if (game.board[cellIdx] !== null) {
           return i.reply({ content: toSmallCaps('Kotak ini sudah terisi!'), flags: MessageFlags.Ephemeral });
        }

        game.board[cellIdx] = game.turn;

        const winner = checkWinner(game.board);
        if (winner) {
          return handleEnd(game, i, winner);
        }

        game.turn = game.turn === 'X' ? 'O' : 'X';
        const nextMover = game.turn === 'X' ? game.playerX : game.playerO;
        const icon = game.turn === 'X' ? '❌' : '⭕';

        const updateText = toSmallCaps(`🎮 **Tic Tac Toe**\n\n❌ <@${game.playerX}>\n⭕ <@${game.playerO}>\n\nGiliran: ${icon} <@${nextMover}>`);
        await i.update({ content: updateText, components: renderBoard(game.board) }).catch(()=>{});
      });

      collector.on('end', (collected, reason) => {
         if (reason === 'time') {
            const g = tttGames.get(waitingRoom.id);
            if (g) {
               tttGames.delete(g.id);
               if (g.msgObj) {
                  g.msgObj.edit({ content: toSmallCaps('Waktu permainan habis! Game Tic Tac Toe dibatalkan.'), components: [] }).catch(()=>({}));
               }
            }
         }
      });

    } else {
      const gameId = 'ttc_' + Date.now();

      const game = {
        id: gameId,
        playerX: userId,
        playerO: null,
        state: 'WAITING',
        board: Array(9).fill(null),
        turn: 'X',
        channelId: ctx.channel.id
      };

      tttGames.set(gameId, game);

      const res = await ctx.reply(toSmallCaps('Menunggu lawan bermain... (Ketik `!ttc` untuk bergabung, atau `!delttc` untuk batal)'));
      game.waitingMsg = ctx.source === 'message' ? res : await ctx.interaction.fetchReply();
    }
  }
};

async function handleEnd(game, interaction, winner, msgObj = null) {
  if (game.collector) game.collector.stop('end');

  const disabledBoard = renderBoard(game.board);
  disabledBoard.forEach(row => row.components.forEach(btn => btn.setDisabled(true)));

  let endText = '';
  if (winner === 'TIE') {
    endText = toSmallCaps(`🎮 **Tic Tac Toe**\n\n❌ <@${game.playerX}>\n⭕ <@${game.playerO}>\n\n**Hasil: SERI!**`);
  } else {
    const winnerId = winner === 'X' ? game.playerX : game.playerO;
    endText = toSmallCaps(`🎮 **Tic Tac Toe**\n\n❌ <@${game.playerX}>\n⭕ <@${game.playerO}>\n\n**🎉 Pemenangnya adalah <@${winnerId}>!**`);
  }

  tttGames.delete(game.id);
  if (interaction) {
    return interaction.update({ content: endText, components: disabledBoard }).catch(()=>{});
  } else if (msgObj) {
    return msgObj.edit({ content: endText, components: disabledBoard }).catch(()=>{});
  }
}
