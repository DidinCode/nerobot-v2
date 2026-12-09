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

module.exports = {
  name: 'delttc',
  aliases: ['delttt', 'deltictactoe'],
  description: toSmallCaps('Membatalkan/menghapus game Tic Tac Toe'),
  category: 'fun',
  async execute(ctx) {
    const userId = ctx.author.id;
    const game = Array.from(tttGames.values()).find(
      g => g.playerX === userId || g.playerO === userId
    );

    if (!game) {
      return ctx.reply(toSmallCaps('Kamu sedang tidak bermain Tic Tac Toe!'));
    }

    if (game.collector) {
      game.collector.stop('cancelled');
    }

    if (game.msgObj) {
      game.msgObj.edit({ content: toSmallCaps('Game Tic Tac Toe dibatalkan oleh pemain.'), components: [] }).catch(() => {});
    }

    if (game.state === 'WAITING' && game.waitingMsg) {
      game.waitingMsg.delete().catch(() => {});
    }

    tttGames.delete(game.id);
    return ctx.reply(toSmallCaps('Game Tic Tac Toe berhasil diakhiri!'));
  }
};
